import "server-only";
import { db } from "./db";
import type { ExpenseType } from "./constants";

// NUMERIC arrives as a string. Sums are done in Postgres; numbers here are for display only.

export type Trip = { id: number; slug: string; name: string };
export type Bank = {
  id: number;
  name: string;
  initialBalance: number;
  spent: number;
  remaining: number;
  expenseCount: number;
};
export type Expense = {
  id: number;
  name: string;
  amount: number;
  type: string;
  date: string;
  bankName: string;
};
export type TypeTotal = { type: string; total: number };

export async function getTrip(userId: number, slug: string): Promise<Trip | null> {
  const [row] = await db()`
    SELECT id, slug, name FROM trips WHERE user_id = ${userId} AND slug = ${slug}`;
  return row ? { id: row.id, slug: row.slug, name: row.name } : null;
}

/** Balances count every expense paid from the bank, not just one trip's. */
export async function getBanks(userId: number): Promise<Bank[]> {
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
}

export async function getTypeTotals(userId: number, tripId: number): Promise<TypeTotal[]> {
  const rows = await db()`
    SELECT type, SUM(amount) AS total FROM expenses
    WHERE user_id = ${userId} AND trip_id = ${tripId}
    GROUP BY type ORDER BY total DESC, type`;
  return rows.map((r) => ({ type: r.type, total: Number(r.total) }));
}

export async function getExpenses(
  userId: number,
  tripId: number,
  filters: { bankId: number | null; type: ExpenseType | null },
): Promise<Expense[]> {
  const rows = await db()`
    SELECT e.id, e.name, e.amount, e.type, e.date::text AS date, b.name AS bank_name
    FROM expenses e JOIN banks b ON b.id = e.bank_id
    WHERE e.user_id = ${userId} AND e.trip_id = ${tripId}
      AND (${filters.bankId}::int IS NULL OR e.bank_id = ${filters.bankId}::int)
      AND (${filters.type}::text IS NULL OR e.type = ${filters.type}::text)
    ORDER BY e.date DESC, e.id DESC`;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    amount: Number(r.amount),
    type: r.type,
    date: r.date,
    bankName: r.bank_name,
  }));
}
