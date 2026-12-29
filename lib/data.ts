import "server-only";
import { cache } from "react";
import { db } from "./db";
import type { Filters } from "./validation";

// NUMERIC arrives as a string. Sums are done in Postgres; numbers here are for display only.

export type Bank = {
  id: number;
  name: string;
  initialBalance: number;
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
};

export type Expense = {
  id: number;
  name: string;
  amount: number;
  type: string;
  date: string;
  bankId: number;
  bankName: string;
  tripId: number | null;
  tripName: string | null;
};

export type ExpenseDay = { date: string; total: number; expenses: Expense[] };

/** Balances count every expense paid from the bank, in or out of a trip. */
export const getBanks = cache(async (userId: number): Promise<Bank[]> => {
  const rows = await db()`
    SELECT b.id, b.name, b.initial_balance,
      COALESCE(SUM(e.amount), 0) AS spent,
      b.initial_balance - COALESCE(SUM(e.amount), 0) AS remaining,
      COUNT(e.id)::int AS expense_count
    FROM banks b LEFT JOIN expenses e ON e.bank_id = b.id
    WHERE b.user_id = ${userId}
    GROUP BY b.id
    ORDER BY b.id`;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    initialBalance: Number(r.initial_balance),
    spent: Number(r.spent),
    remaining: Number(r.remaining),
    expenseCount: r.expense_count,
  }));
});

/** Most recently used first; new trips with no expenses lead the list. */
export const getTrips = cache(async (userId: number): Promise<Trip[]> => {
  const rows = await db()`
    SELECT t.id, t.slug, t.name,
      COALESCE(SUM(e.amount), 0) AS total,
      COUNT(e.id)::int AS expense_count,
      MIN(e.date)::text AS first_date,
      MAX(e.date)::text AS last_date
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
  }));
});

/** What a summary covers: one trip, a date range (end exclusive), or both. */
export type Scope = { tripId?: number; from?: string; to?: string };

export async function getTypeTotals(userId: number, { tripId, from, to }: Scope) {
  const rows = await db()`
    SELECT type, SUM(amount) AS total FROM expenses
    WHERE user_id = ${userId}
      AND (${tripId ?? null}::int IS NULL OR trip_id = ${tripId ?? null}::int)
      AND (${from ?? null}::date IS NULL OR date >= ${from ?? null}::date)
      AND (${to ?? null}::date IS NULL OR date < ${to ?? null}::date)
    GROUP BY type ORDER BY total DESC, type`;
  return rows.map((r) => ({ type: r.type as string, total: Number(r.total) }));
}

export async function getDayTotals(userId: number, { tripId, from, to }: Scope) {
  const rows = await db()`
    SELECT date::text AS date, SUM(amount) AS total FROM expenses
    WHERE user_id = ${userId}
      AND (${tripId ?? null}::int IS NULL OR trip_id = ${tripId ?? null}::int)
      AND (${from ?? null}::date IS NULL OR date >= ${from ?? null}::date)
      AND (${to ?? null}::date IS NULL OR date < ${to ?? null}::date)
    GROUP BY date ORDER BY date`;
  return rows.map((r) => ({ date: r.date as string, total: Number(r.total) }));
}

export async function getTotal(userId: number, from: string, to: string): Promise<number> {
  const [row] = await db()`
    SELECT COALESCE(SUM(amount), 0) AS total FROM expenses
    WHERE user_id = ${userId} AND date >= ${from}::date AND date < ${to}::date`;
  return Number(row!.total);
}

/** Months that have expenses, newest first. */
export async function getMonths(userId: number): Promise<string[]> {
  const rows = await db()`
    SELECT DISTINCT to_char(date, 'YYYY-MM') AS month FROM expenses
    WHERE user_id = ${userId} ORDER BY month DESC`;
  return rows.map((r) => r.month);
}

/**
 * Expenses grouped by day, newest first. Day totals and the overall count and total cover every
 * match, including rows past `limit`.
 */
export async function getExpenseDays(
  userId: number,
  filters: Partial<Filters>,
  limit: number,
): Promise<{ days: ExpenseDay[]; shown: number; count: number; total: number }> {
  const { bankId = null, type = null, tripId = null, month = null, query = null } = filters;
  const rows = await db()`
    SELECT e.id, e.name, e.amount, e.type, e.date::text AS date,
      e.bank_id, b.name AS bank_name, e.trip_id, t.name AS trip_name,
      SUM(e.amount) OVER (PARTITION BY e.date) AS day_total,
      COUNT(*) OVER ()::int AS match_count,
      SUM(e.amount) OVER () AS match_total
    FROM expenses e
    JOIN banks b ON b.id = e.bank_id
    LEFT JOIN trips t ON t.id = e.trip_id
    WHERE e.user_id = ${userId}
      AND (${bankId}::int IS NULL OR e.bank_id = ${bankId}::int)
      AND (${type}::text IS NULL OR e.type = ${type}::text)
      AND (${tripId}::int IS NULL OR e.trip_id = ${tripId}::int)
      AND (${month}::text IS NULL OR to_char(e.date, 'YYYY-MM') = ${month}::text)
      AND (${query}::text IS NULL OR strpos(lower(e.name), lower(${query}::text)) > 0)
    ORDER BY e.date DESC, e.id DESC
    LIMIT ${limit}::int`;

  const days: ExpenseDay[] = [];
  for (const r of rows) {
    let day = days.at(-1);
    if (day?.date !== r.date) {
      day = { date: r.date, total: Number(r.day_total), expenses: [] };
      days.push(day);
    }
    day!.expenses.push({
      id: r.id,
      name: r.name,
      amount: Number(r.amount),
      type: r.type,
      date: r.date,
      bankId: r.bank_id,
      bankName: r.bank_name,
      tripId: r.trip_id,
      tripName: r.trip_name,
    });
  }
  return {
    days,
    shown: rows.length,
    count: rows[0]?.match_count ?? 0,
    total: Number(rows[0]?.match_total ?? 0),
  };
}
