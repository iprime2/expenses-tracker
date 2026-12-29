"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { db } from "@/lib/db";
import { setInitialPin, verifyPin } from "@/lib/pin";
import { endSession, getUser, lock, requireUnlockedUser, unlock } from "@/lib/session";
import { bankSchema, expenseSchema, idSchema, pinSchema } from "@/lib/validation";

export type ActionResult = { error?: string };

const firstError = (error: z.ZodError): ActionResult => ({
  error: error.issues[0]?.message ?? "Invalid input",
});

const refresh = () => revalidatePath("/trips/[slug]", "page");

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

export async function addBank(form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const parsed = bankSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return firstError(parsed.error);

  const { name, initialBalance } = parsed.data;
  await db()`
    INSERT INTO banks (user_id, name, initial_balance) VALUES (${user.id}, ${name}, ${initialBalance})`;
  refresh();
  return {};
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
  return rows.length ? {} : { error: "This bank has changed. Check it and try again." };
}

export async function addExpense(form: FormData): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const parsed = expenseSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return firstError(parsed.error);

  const { tripId, name, amount, bankId, type, date } = parsed.data;
  // Selecting from banks and trips makes sure both belong to this user.
  const rows = await db()`
    INSERT INTO expenses (user_id, bank_id, trip_id, name, amount, type, date)
    SELECT ${user.id}, b.id, t.id, ${name}, ${amount}::numeric, ${type}, ${date}::date
    FROM banks b, trips t
    WHERE b.id = ${bankId} AND b.user_id = ${user.id} AND t.id = ${tripId} AND t.user_id = ${user.id}
    RETURNING id`;
  refresh();
  return rows.length ? {} : { error: "That bank no longer exists. Choose another." };
}

export async function removeExpense(expenseId: number): Promise<ActionResult> {
  const user = await requireUnlockedUser();
  const id = idSchema.safeParse(expenseId);
  if (!id.success) return { error: "Invalid expense" };
  await db()`DELETE FROM expenses WHERE id = ${id.data} AND user_id = ${user.id}`;
  refresh();
  return {};
}
