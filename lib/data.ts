import "server-only";
import { cache } from "react";
import type { BudgetRows } from "./budget";
import { NPR_PER, type Currency } from "./constants";
import { db } from "./db";
import type { Filters } from "./validation";

// Every amount is in NPR, except in the budget at the end. NUMERIC arrives as a string. Sums are done in Postgres; numbers here are for display only.

/** Money put into a bank after it was added. */
/** What was bought before, for filling in the next one. */
export type PastName = { name: string; type: string };

export type Deposit = { id: number; amount: number; note: string; date: string };

/** Money moved between a bank and another one of its tracker, seen from the first. */
export type Transfer = {
  id: number;
  amount: number;
  date: string;
  /** True if the money came in, false if it went out. */
  incoming: boolean;
  /** The other bank, or null if it has been removed. */
  other: string | null;
};

export type Bank = {
  id: number;
  /** The trip it belongs to, or null for the main tracker. */
  tripId: number | null;
  name: string;
  /** Which badge colour it has. */
  color: number;
  initialBalance: number;
  /** What the balance was typed in. */
  currency: Currency;
  /** Newest first. `added` is their total. */
  deposits: Deposit[];
  added: number;
  /** Newest first. */
  transfers: Transfer[];
  movedIn: number;
  movedOut: number;
  spent: number;
  remaining: number;
  expenseCount: number;
};

export type Trip = {
  id: number;
  slug: string;
  name: string;
  total: number;
  expenseCount: number;
  firstDate: string | null;
  lastDate: string | null;
  /** How the trip appears in the main tracker, or null if it isn't linked. */
  link: { type: string; date: string } | null;
};

export type Expense = {
  id: number;
  name: string;
  amount: number;
  /** What the amount was typed in. */
  currency: Currency;
  type: string;
  date: string;
  bankId: number;
  bankName: string;
  bankColor: number;
  /** The trip it is tracked in, or null for the main tracker. */
  tripId: number | null;
};

/** A linked trip, as it appears in the main tracker. */
export type LinkedTrip = {
  tripId: number;
  slug: string;
  name: string;
  amount: number;
  type: string;
  expenseCount: number;
};

export type TrackerDay = { date: string; total: number; trips: LinkedTrip[]; expenses: Expense[] };

/** Banks of every tracker. */
export const getAllBanks = cache(async (userId: number): Promise<Bank[]> => {
  const rows = await db()`
    SELECT b.id, b.trip_id, b.name, COALESCE(b.color, b.id) AS color, b.initial_balance, b.currency,
      d.deposits, d.added, m.transfers, m.moved_in, m.moved_out, e.spent, e.expense_count,
      b.initial_balance + d.added + m.moved_in - m.moved_out - e.spent AS remaining
    FROM banks b
    CROSS JOIN LATERAL (
      SELECT COALESCE(SUM(amount), 0) AS spent, COUNT(*)::int AS expense_count
      FROM expenses WHERE bank_id = b.id
    ) e
    CROSS JOIN LATERAL (
      SELECT COALESCE(SUM(amount), 0) AS added,
        COALESCE(
          json_agg(json_build_object('id', id, 'amount', amount, 'note', note, 'date', date)
            ORDER BY date DESC, id DESC),
          '[]'
        ) AS deposits
      FROM deposits WHERE bank_id = b.id
    ) d
    CROSS JOIN LATERAL (
      SELECT COALESCE(SUM(t.amount) FILTER (WHERE t.to_bank_id = b.id), 0) AS moved_in,
        COALESCE(SUM(t.amount) FILTER (WHERE t.from_bank_id = b.id), 0) AS moved_out,
        COALESCE(
          json_agg(json_build_object('id', t.id, 'amount', t.amount, 'date', t.date,
              'incoming', COALESCE(t.to_bank_id = b.id, false), 'other', o.name)
            ORDER BY t.date DESC, t.id DESC),
          '[]'
        ) AS transfers
      FROM (
        SELECT * FROM transfers WHERE from_bank_id = b.id
        UNION ALL
        SELECT * FROM transfers WHERE to_bank_id = b.id
      ) t
      LEFT JOIN banks o ON o.id = CASE WHEN t.to_bank_id = b.id THEN t.from_bank_id ELSE t.to_bank_id END
    ) m
    WHERE b.user_id = ${userId}
    ORDER BY b.id`;
  return rows.map((r) => ({
    id: r.id,
    tripId: r.trip_id,
    name: r.name,
    color: r.color,
    initialBalance: Number(r.initial_balance),
    currency: r.currency,
    deposits: r.deposits,
    added: Number(r.added),
    transfers: r.transfers,
    movedIn: Number(r.moved_in),
    movedOut: Number(r.moved_out),
    spent: Number(r.spent),
    remaining: Number(r.remaining),
    expenseCount: r.expense_count,
  }));
});

/** One tracker's banks. Trips never share banks with the main tracker or each other. */
export async function getBanks(userId: number, tripId: number | null): Promise<Bank[]> {
  return (await getAllBanks(userId)).filter((bank) => bank.tripId === tripId);
}

/** Most recently used first; new trips with no expenses lead the list. */
export const getTrips = cache(async (userId: number): Promise<Trip[]> => {
  const rows = await db()`
    SELECT t.id, t.slug, t.name,
      COALESCE(SUM(e.amount), 0) AS total,
      COUNT(e.id)::int AS expense_count,
      MIN(e.date)::text AS first_date,
      MAX(e.date)::text AS last_date,
      t.linked_type, t.linked_date::text AS linked_date
    FROM trips t LEFT JOIN expenses e ON e.trip_id = t.id
    WHERE t.user_id = ${userId}
    GROUP BY t.id
    ORDER BY MAX(e.date) DESC NULLS FIRST, t.id DESC`;
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    total: Number(r.total),
    expenseCount: r.expense_count,
    firstDate: r.first_date,
    lastDate: r.last_date,
    link: r.linked_date ? { type: r.linked_type, date: r.linked_date } : null,
  }));
});

/** One tracker (a trip, or null for the main one), optionally within dates (end exclusive). */
export type Scope = { tripId: number | null; from?: string; to?: string };

export async function getTypeTotals(userId: number, { tripId, from, to }: Scope) {
  const rows = await db()`
    SELECT type, SUM(amount) AS total FROM tracker_items
    WHERE user_id = ${userId}
      AND tracker_id IS NOT DISTINCT FROM ${tripId}::int
      AND (${from ?? null}::date IS NULL OR date >= ${from ?? null}::date)
      AND (${to ?? null}::date IS NULL OR date < ${to ?? null}::date)
    GROUP BY type HAVING SUM(amount) > 0 ORDER BY total DESC, type`;
  return rows.map((r) => ({ type: r.type as string, total: Number(r.total) }));
}

export async function getDayTotals(userId: number, { tripId, from, to }: Scope) {
  const rows = await db()`
    SELECT date::text AS date, SUM(amount) AS total FROM tracker_items
    WHERE user_id = ${userId}
      AND tracker_id IS NOT DISTINCT FROM ${tripId}::int
      AND (${from ?? null}::date IS NULL OR date >= ${from ?? null}::date)
      AND (${to ?? null}::date IS NULL OR date < ${to ?? null}::date)
    GROUP BY date ORDER BY date`;
  return rows.map((r) => ({ date: r.date as string, total: Number(r.total) }));
}

/**
 * Everyday spending (without linked trips) by type between two dates (end exclusive), to compare
 * a month with. Null if tracking hadn't begun by the first week, as the comparison would mislead.
 */
export async function getEverydayTotals(userId: number, from: string, to: string): Promise<Map<string, number> | null> {
  const rows = await db()`
    SELECT type, SUM(amount) AS total FROM expenses
    WHERE user_id = ${userId} AND trip_id IS NULL AND date >= ${from}::date AND date < ${to}::date
      AND EXISTS (
        SELECT 1 FROM expenses WHERE user_id = ${userId} AND trip_id IS NULL AND date < ${from}::date + 7
      )
    GROUP BY type`;
  return rows.length ? new Map(rows.map((r) => [r.type, Number(r.total)])) : null;
}

export type Limit = { amount: number; currency: Currency };

/** The main tracker's limit in a month: the latest one set by then. */
export async function getLimit(userId: number, month: string): Promise<Limit | null> {
  const [row] = await db()`
    SELECT amount, currency FROM monthly_limits
    WHERE user_id = ${userId} AND month <= ${`${month}-01`}::date
    ORDER BY month DESC LIMIT 1`;
  return row?.amount ? { amount: Number(row.amount), currency: row.currency } : null;
}

/** The limits on single types in a month: for each type, the latest one set by then. */
export async function getTypeLimits(userId: number, month: string): Promise<{ type: string; limit: Limit }[]> {
  const rows = await db()`
    SELECT DISTINCT ON (type) type, amount, currency FROM type_limits
    WHERE user_id = ${userId} AND month <= ${`${month}-01`}::date
    ORDER BY type, month DESC`;
  return rows
    .filter((r) => r.amount)
    .map((r) => ({ type: r.type, limit: { amount: Number(r.amount), currency: r.currency } }));
}

/** Months with anything in the main tracker, newest first. */
export async function getMonths(userId: number): Promise<string[]> {
  const rows = await db()`
    SELECT DISTINCT to_char(date, 'YYYY-MM') AS month FROM tracker_items
    WHERE user_id = ${userId} AND tracker_id IS NULL ORDER BY month DESC`;
  return rows.map((r) => r.month);
}

/**
 * One tracker's lines grouped by day, newest first. Day totals and the overall count and total
 * cover every match, including rows past `limit`. A linked trip can be paid from several banks,
 * so filtering by bank leaves it out.
 */
export async function getTrackerDays(
  userId: number,
  tripId: number | null,
  filters: Partial<Filters> & { day?: string | null },
  limit: number,
): Promise<{ days: TrackerDay[]; shown: number; count: number; total: number }> {
  const { bankId = null, type = null, month = null, query = null, day: onDay = null } = filters;
  const rows = await db()`
    SELECT i.id, i.name, i.amount, i.currency, i.type, i.date::text AS date, i.tracker_id,
      i.bank_id, b.name AS bank_name, COALESCE(b.color, b.id) AS bank_color, i.linked_trip_id, t.slug,
      (SELECT COUNT(*) FROM expenses e WHERE e.trip_id = i.linked_trip_id)::int AS expense_count,
      SUM(i.amount) OVER (PARTITION BY i.date) AS day_total,
      COUNT(*) OVER ()::int AS match_count,
      SUM(i.amount) OVER () AS match_total
    FROM tracker_items i
    LEFT JOIN banks b ON b.id = i.bank_id
    LEFT JOIN trips t ON t.id = i.linked_trip_id
    WHERE i.user_id = ${userId}
      AND i.tracker_id IS NOT DISTINCT FROM ${tripId}::int
      AND (${bankId}::int IS NULL OR i.bank_id = ${bankId}::int)
      AND (${type}::text IS NULL OR i.type = ${type}::text)
      AND (${month}::text IS NULL OR to_char(i.date, 'YYYY-MM') = ${month}::text)
      AND (${onDay}::date IS NULL OR i.date = ${onDay}::date)
      AND (${query}::text IS NULL OR strpos(lower(i.name), lower(${query}::text)) > 0)
    ORDER BY i.date DESC, i.linked_trip_id DESC NULLS LAST, i.id DESC
    LIMIT ${limit}::int`;

  const days: TrackerDay[] = [];
  for (const r of rows) {
    let day = days.at(-1);
    if (day?.date !== r.date) {
      day = { date: r.date, total: Number(r.day_total), trips: [], expenses: [] };
      days.push(day);
    }
    const line = { name: r.name, amount: Number(r.amount), type: r.type };
    if (r.linked_trip_id) {
      day!.trips.push({ ...line, tripId: r.linked_trip_id, slug: r.slug, expenseCount: r.expense_count });
    } else {
      day!.expenses.push({
        ...line,
        id: r.id,
        currency: r.currency,
        date: r.date,
        bankId: r.bank_id,
        bankName: r.bank_name,
        bankColor: r.bank_color,
        tripId: r.tracker_id,
      });
    }
  }
  return {
    days,
    shown: rows.length,
    count: rows[0]?.match_count ?? 0,
    total: Number(rows[0]?.match_total ?? 0),
  };
}

/** Names used before with the type each had last, the latest first. */
export async function getPastNames(userId: number): Promise<PastName[]> {
  const rows = await db()`
    SELECT name, type FROM (
      SELECT DISTINCT ON (lower(name)) id, name, type FROM expenses
      WHERE user_id = ${userId}
      ORDER BY lower(name), id DESC
    ) latest
    ORDER BY id DESC
    LIMIT 200`;
  return rows.map((r) => ({ name: r.name, type: r.type }));
}

/** Months with a budget, oldest first. */
export const getBudgetMonths = cache(async (userId: number): Promise<string[]> => {
  const rows = await db()`
    SELECT DISTINCT to_char(month, 'YYYY-MM') AS month FROM budget_lines WHERE user_id = ${userId} ORDER BY month`;
  return rows.map((r) => r.month);
});

/** Every row of a month's budget, each in the currency it was typed in, in the order it was written down. */
export async function getBudgetRows(userId: number, month: string): Promise<BudgetRows> {
  const first = `${month}-01`;
  const [lines, entries, accounts, exchanges] = await Promise.all([
    db()`
      SELECT id, section, kind, name, amount, currency, done, to_check, note FROM budget_lines
      WHERE user_id = ${userId} AND month = ${first}::date ORDER BY section, position, id`,
    db()`
      SELECT id, kind, name, date::text AS date, amount, currency, account_id, line_id, exchange_id, spending,
        friend_share, friends, to_check, note
      FROM budget_entries WHERE user_id = ${userId} AND month = ${first}::date ORDER BY position, id`,
    db()`
      SELECT a.id, a.name, a.kind, a.parent_id, a.is_main, m.balance, m.card_limit,
        (SELECT SUM(e.amount * CASE e.currency WHEN 'INR' THEN ${NPR_PER.INR}::numeric ELSE 1 END) FROM budget_entries e
          WHERE e.account_id = a.id AND e.kind = 'move' AND e.month <= ${first}::date) AS saved
      FROM accounts a LEFT JOIN account_months m ON m.account_id = a.id AND m.month = ${first}::date
      WHERE a.user_id = ${userId} ORDER BY a.position, a.id`,
    db()`
      SELECT id, person, date::text AS date, sent, sent_currency, received, received_currency, rate, went_to, to_check, note
      FROM exchanges WHERE user_id = ${userId} AND month = ${first}::date ORDER BY date NULLS LAST, id`,
  ]);
  const number = (value: string | null) => (value === null ? null : Number(value));
  return {
    lines: lines.map((r) => ({
      id: r.id,
      section: r.section,
      kind: r.kind,
      name: r.name,
      amount: Number(r.amount),
      currency: r.currency,
      done: r.done,
      toCheck: r.to_check,
      note: r.note,
    })),
    entries: entries.map((r) => ({
      id: r.id,
      kind: r.kind,
      name: r.name,
      date: r.date,
      amount: Number(r.amount),
      currency: r.currency,
      accountId: r.account_id,
      lineId: r.line_id,
      exchangeId: r.exchange_id,
      spending: r.spending,
      friendShare: number(r.friend_share),
      friends: r.friends,
      toCheck: r.to_check,
      note: r.note,
    })),
    accounts: accounts.map((r) => ({
      id: r.id,
      name: r.name,
      kind: r.kind,
      parentId: r.parent_id,
      isMain: r.is_main,
      balance: number(r.balance),
      cardLimit: number(r.card_limit),
      saved: number(r.saved),
    })),
    exchanges: exchanges.map((r) => ({
      id: r.id,
      person: r.person,
      date: r.date,
      sent: number(r.sent),
      sentCurrency: r.sent_currency,
      received: Number(r.received),
      receivedCurrency: r.received_currency,
      rate: number(r.rate),
      wentTo: r.went_to,
      toCheck: r.to_check,
      note: r.note,
    })),
  };
}
