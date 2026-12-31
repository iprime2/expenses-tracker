"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { HIDE_BALANCES_COOKIE, NPR_PER, type Currency } from "@/lib/constants";
import { showCurrency, showDefaultCurrency } from "@/lib/currency";
import { db } from "@/lib/db";
import { todayInNepal } from "@/lib/format";
import { setInitialPin, verifyPin } from "@/lib/pin";
import { endSession, getUser, lock, requireUnlockedUser, unlock } from "@/lib/session";
import { slugify } from "@/lib/slug";
import { BANK_TONES } from "@/lib/tones";
import { bankSchema, currencySchema, depositSchema, expenseSchema, idSchema, limitSchema, pinSchema, transferSchema, tripLinkSchema, tripSchema, typeSchema } from "@/lib/validation";

export type ActionResult = { error?: string };

const firstError = (error: z.ZodError): ActionResult => ({
  error: error.issues[0]?.message ?? "Invalid input",
});

// Any change can move a balance or a total on every page.
const refresh = () => revalidatePath("/", "layout");

export async function submitPin(form: FormData): Promise<ActionResult> {
  const user = await getUser();
  if (!user) redirect("/login");

  const parsed = pinSchema.safeParse(form.get("pin"));
  if (!parsed.success) return firstError(parsed.error);

  if (user.hasPin) {
    const result = await verifyPin(user.id, parsed.data);
    if (!result.ok) {
      if (result.locked) return { error: "Too many wrong attempts. Try again in 15 minutes." };
      const n = result.attemptsLeft;
      return { error: `Wrong PIN. ${n} ${n === 1 ? "attempt" : "attempts"} left.` };
    }
  } else {
    if (form.get("confirm") !== parsed.data) return { error: "The PINs don't match" };
    if (!(await setInitialPin(user.id, parsed.data))) {
      return { error: "A PIN is already set. Reload the page and enter it." };
    }
  }

  await unlock(user.id);
  await showDefaultCurrency();
  redirect("/");
}

export async function lockApp() {
  await lock();
  redirect("/pin");
}

export async function signOut() {
  await endSession();
  redirect("/login");
}

/** Shows amounts in either currency for now, on this device. Stored amounts don't change. */
export async function setCurrency(currency: Currency): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const parsed = currencySchema.safeParse(currency);
  if (!parsed.success) return firstError(parsed.error);
  if (parsed.data === user.defaultCurrency) await showDefaultCurrency();
  else await showCurrency(parsed.data);
  refresh();
  return {};
}

/** Remembers on this device whether bank balances are hidden. */
export async function setBalancesHidden(hidden: boolean): Promise<ActionResult> {
  await requireUnlockedUser();
  const store = await cookies();
  if (hidden === true) {
    store.set(HIDE_BALANCES_COOKIE, "1", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 365 * 24 * 60 * 60,
    });
  } else {
    store.delete(HIDE_BALANCES_COOKIE);
  }
  return {};
}

/** Saves the currency the app opens in, on every device, and shows it right away. */
export async function setDefaultCurrency(currency: Currency): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const parsed = currencySchema.safeParse(currency);
  if (!parsed.success) return firstError(parsed.error);
  await db()`UPDATE users SET default_currency = ${parsed.data} WHERE id = ${user.id}`;
  await showDefaultCurrency();
  refresh();
  return {};
}

/** Adds a bank to a trip, or to the main tracker when `tripId` is null. */
export async function addBank(tripId: number | null, form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const trip = idSchema.nullable().safeParse(tripId);
  if (!trip.success) return { error: "Invalid trip" };
  const parsed = bankSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return firstError(parsed.error);

  const { name, initialBalance, currency } = parsed.data;
  const rows = await db()`
    INSERT INTO banks (user_id, trip_id, name, initial_balance, currency, color)
    SELECT ${user.id}, ${trip.data}::int, ${name},
      ROUND(${initialBalance}::numeric * ${NPR_PER[currency]}::numeric, 2), ${currency},
      -- The first colour that the fewest of this tracker's banks have.
      (SELECT c FROM generate_series(0, ${BANK_TONES.length - 1}::int) c
        LEFT JOIN banks b ON b.user_id = ${user.id} AND b.trip_id IS NOT DISTINCT FROM ${trip.data}::int
          AND COALESCE(b.color, b.id) % ${BANK_TONES.length}::int = c
        GROUP BY c ORDER BY COUNT(b.id), c LIMIT 1)
    WHERE ${trip.data}::int IS NULL
      OR EXISTS (SELECT 1 FROM trips WHERE id = ${trip.data}::int AND user_id = ${user.id})
    RETURNING id`;
  refresh();
  return rows.length ? {} : { error: "That trip no longer exists." };
}

export async function updateBank(bankId: number, form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(bankId);
  const parsed = bankSchema.safeParse(Object.fromEntries(form));
  if (!id.success) return { error: "Invalid bank" };
  if (!parsed.success) return firstError(parsed.error);

  const { name, initialBalance, currency } = parsed.data;
  const rows = await db()`
    UPDATE banks SET name = ${name}, currency = ${currency},
      initial_balance = ROUND(${initialBalance}::numeric * ${NPR_PER[currency]}::numeric, 2)
    WHERE id = ${id.data} AND user_id = ${user.id} RETURNING id`;
  refresh();
  return rows.length ? {} : { error: "That bank no longer exists." };
}

/**
 * Deleting a bank deletes its expenses too. `confirmedCount` is how many the user was warned
 * about; if more were added since (say, on another device), nothing is deleted.
 */
export async function removeBank(bankId: number, confirmedCount: number): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(bankId);
  if (!id.success || !Number.isInteger(confirmedCount)) return { error: "Invalid bank" };

  const rows = await db()`
    DELETE FROM banks WHERE id = ${id.data} AND user_id = ${user.id}
      AND (SELECT COUNT(*) FROM expenses WHERE bank_id = ${id.data}) <= ${confirmedCount}::int
    RETURNING id`;
  refresh();
  return rows.length ? {} : { error: "This bank has new expenses. Check it and try again." };
}

/** Puts money into a bank. It raises the balance and never counts as spending. */
export async function addDeposit(bankId: number, form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(bankId);
  const parsed = depositSchema.safeParse(Object.fromEntries(form));
  if (!id.success) return { error: "Invalid bank" };
  if (!parsed.success) return firstError(parsed.error);

  const { amount, currency, note, date, requestId = null } = parsed.data;
  const rows = await db()`
    INSERT INTO deposits (bank_id, amount, note, date, request_id)
    SELECT id, ROUND(${amount}::numeric * ${NPR_PER[currency]}::numeric, 2), ${note}, ${date}::date, ${requestId}::uuid
    FROM banks WHERE id = ${id.data} AND user_id = ${user.id}
    ON CONFLICT (request_id) DO UPDATE SET amount = EXCLUDED.amount, note = EXCLUDED.note, date = EXCLUDED.date
      WHERE deposits.bank_id = EXCLUDED.bank_id
    RETURNING id`;
  refresh();
  return rows.length ? {} : { error: "That bank no longer exists." };
}

export async function removeDeposit(depositId: number): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(depositId);
  if (!id.success) return { error: "Invalid entry" };
  await db()`
    DELETE FROM deposits d USING banks b
    WHERE d.id = ${id.data} AND b.id = d.bank_id AND b.user_id = ${user.id}`;
  refresh();
  return {};
}

/** Moves money between two banks of one tracker. One row changes both balances, and nothing is spent. */
export async function addTransfer(form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const parsed = transferSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return firstError(parsed.error);

  const { amount, currency, fromBankId, toBankId, date, requestId = null } = parsed.data;
  const rows = await db()`
    INSERT INTO transfers (user_id, from_bank_id, to_bank_id, amount, date, request_id)
    SELECT ${user.id}, f.id, t.id, ROUND(${amount}::numeric * ${NPR_PER[currency]}::numeric, 2), ${date}::date, ${requestId}::uuid
    FROM banks f JOIN banks t ON t.user_id = f.user_id AND t.trip_id IS NOT DISTINCT FROM f.trip_id
    WHERE f.id = ${fromBankId} AND t.id = ${toBankId} AND f.user_id = ${user.id}
    ON CONFLICT (request_id) DO UPDATE SET from_bank_id = EXCLUDED.from_bank_id, to_bank_id = EXCLUDED.to_bank_id,
      amount = EXCLUDED.amount, date = EXCLUDED.date
      WHERE transfers.user_id = EXCLUDED.user_id
    RETURNING id`;
  refresh();
  return rows.length ? {} : { error: "One of these banks no longer exists." };
}

/** Undoes a move, which changes both balances back. */
export async function removeTransfer(transferId: number): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(transferId);
  if (!id.success) return { error: "Invalid entry" };
  await db()`DELETE FROM transfers WHERE id = ${id.data} AND user_id = ${user.id}`;
  refresh();
  return {};
}

/** Limits this month and every later one. Earlier months keep the limit they had. */
export async function setLimit(form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const parsed = limitSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return firstError(parsed.error);
  const { amount, currency } = parsed.data;
  await db()`
    INSERT INTO monthly_limits (user_id, month, amount, currency)
    VALUES (${user.id}, date_trunc('month', ${todayInNepal()}::date),
      ROUND(${amount}::numeric * ${NPR_PER[currency]}::numeric, 2), ${currency})
    ON CONFLICT (user_id, month) DO UPDATE SET amount = EXCLUDED.amount, currency = EXCLUDED.currency`;
  refresh();
  return {};
}

/** Ends the limit from this month on. */
export async function removeLimit(): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  await db()`
    INSERT INTO monthly_limits (user_id, month, amount)
    VALUES (${user.id}, date_trunc('month', ${todayInNepal()}::date), NULL)
    ON CONFLICT (user_id, month) DO UPDATE SET amount = NULL`;
  refresh();
  return {};
}

/** Limits one type from this month on, next to any overall limit. */
export async function setTypeLimit(form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const type = typeSchema.safeParse(form.get("type"));
  if (!type.success) return firstError(type.error);
  const parsed = limitSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return firstError(parsed.error);
  const { amount, currency } = parsed.data;
  await db()`
    INSERT INTO type_limits (user_id, type, month, amount, currency)
    VALUES (${user.id}, ${type.data}, date_trunc('month', ${todayInNepal()}::date),
      ROUND(${amount}::numeric * ${NPR_PER[currency]}::numeric, 2), ${currency})
    ON CONFLICT (user_id, type, month) DO UPDATE SET amount = EXCLUDED.amount, currency = EXCLUDED.currency`;
  refresh();
  return {};
}

/** Ends a type's limit from this month on. */
export async function removeTypeLimit(type: string): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const parsed = typeSchema.safeParse(type);
  if (!parsed.success) return firstError(parsed.error);
  await db()`
    INSERT INTO type_limits (user_id, type, month, amount)
    VALUES (${user.id}, ${parsed.data}, date_trunc('month', ${todayInNepal()}::date), NULL)
    ON CONFLICT (user_id, type, month) DO UPDATE SET amount = NULL`;
  refresh();
  return {};
}

/** The expense joins its bank's tracker, so a trip and the main tracker can't mix. */
export async function addExpense(form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const parsed = expenseSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return firstError(parsed.error);

  const { name, amount, currency, bankId, type, date, requestId = null } = parsed.data;
  const rows = await db()`
    INSERT INTO expenses (user_id, bank_id, trip_id, name, amount, currency, type, date, request_id)
    SELECT ${user.id}, b.id, b.trip_id, ${name},
      ROUND(${amount}::numeric * ${NPR_PER[currency]}::numeric, 2), ${currency}, ${type}, ${date}::date, ${requestId}::uuid
    FROM banks b
    WHERE b.id = ${bankId} AND b.user_id = ${user.id}
    ON CONFLICT (request_id) DO UPDATE SET bank_id = EXCLUDED.bank_id, trip_id = EXCLUDED.trip_id,
      name = EXCLUDED.name, amount = EXCLUDED.amount, currency = EXCLUDED.currency, type = EXCLUDED.type,
      date = EXCLUDED.date
      WHERE expenses.user_id = EXCLUDED.user_id
    RETURNING id`;
  refresh();
  return rows.length ? {} : { error: "That bank no longer exists. Choose another." };
}

/** An expense can move between banks of its own tracker only. */
export async function updateExpense(expenseId: number, form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(expenseId);
  const parsed = expenseSchema.safeParse(Object.fromEntries(form));
  if (!id.success) return { error: "Invalid expense" };
  if (!parsed.success) return firstError(parsed.error);

  const { name, amount, currency, bankId, type, date } = parsed.data;
  const rows = await db()`
    UPDATE expenses e SET bank_id = b.id, name = ${name},
      amount = ROUND(${amount}::numeric * ${NPR_PER[currency]}::numeric, 2),
      currency = ${currency}, type = ${type}, date = ${date}::date
    FROM banks b
    WHERE e.id = ${id.data} AND e.user_id = ${user.id}
      AND b.id = ${bankId} AND b.user_id = ${user.id}
      AND b.trip_id IS NOT DISTINCT FROM e.trip_id
    RETURNING e.id`;
  refresh();
  return rows.length ? {} : { error: "This expense or its bank no longer exists." };
}

export async function removeExpense(expenseId: number): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(expenseId);
  if (!id.success) return { error: "Invalid expense" };
  await db()`DELETE FROM expenses WHERE id = ${id.data} AND user_id = ${user.id}`;
  refresh();
  return {};
}

export async function addTrip(form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const parsed = tripSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return firstError(parsed.error);

  const base = slugify(parsed.data.name);
  for (let n = 1; n <= 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const rows = await db()`
      INSERT INTO trips (user_id, slug, name) VALUES (${user.id}, ${slug}, ${parsed.data.name})
      ON CONFLICT (user_id, slug) DO NOTHING RETURNING id`;
    if (rows.length) {
      refresh();
      redirect(`/trips/${slug}`);
    }
  }
  return { error: "You have many trips with this name. Choose another." };
}

/** Changes the name only. The link stays the same, so bookmarks keep working. */
export async function updateTrip(tripId: number, form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(tripId);
  const parsed = tripSchema.safeParse(Object.fromEntries(form));
  if (!id.success) return { error: "Invalid trip" };
  if (!parsed.success) return firstError(parsed.error);

  const rows = await db()`
    UPDATE trips SET name = ${parsed.data.name}
    WHERE id = ${id.data} AND user_id = ${user.id} RETURNING id`;
  refresh();
  return rows.length ? {} : { error: "That trip no longer exists." };
}

/** Shows the trip in the main tracker as one line, or changes that line's type and date. */
export async function linkTrip(tripId: number, form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(tripId);
  const parsed = tripLinkSchema.safeParse(Object.fromEntries(form));
  if (!id.success) return { error: "Invalid trip" };
  if (!parsed.success) return firstError(parsed.error);

  const rows = await db()`
    UPDATE trips SET linked_type = ${parsed.data.type}, linked_date = ${parsed.data.date}::date
    WHERE id = ${id.data} AND user_id = ${user.id} RETURNING id`;
  refresh();
  return rows.length ? {} : { error: "That trip no longer exists." };
}

/** Takes the trip out of the main tracker. The trip and its expenses don't change. */
export async function unlinkTrip(tripId: number): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(tripId);
  if (!id.success) return { error: "Invalid trip" };
  await db()`
    UPDATE trips SET linked_type = NULL, linked_date = NULL
    WHERE id = ${id.data} AND user_id = ${user.id}`;
  refresh();
  return {};
}

/** Deletes the trip with its banks and expenses. `confirmedCount` works as in removeBank. */
export async function removeTrip(tripId: number, confirmedCount: number): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(tripId);
  if (!id.success || !Number.isInteger(confirmedCount)) return { error: "Invalid trip" };

  const rows = await db()`
    DELETE FROM trips WHERE id = ${id.data} AND user_id = ${user.id}
      AND (SELECT COUNT(*) FROM expenses WHERE trip_id = ${id.data}) <= ${confirmedCount}::int
    RETURNING id`;
  refresh();
  if (!rows.length) return { error: "This trip has new expenses. Check it and try again." };
  redirect("/trips");
}
