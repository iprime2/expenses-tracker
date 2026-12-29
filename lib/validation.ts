import { z } from "zod";
import { EXPENSE_TYPES } from "./constants";

const MAX_AMOUNT = 9_999_999_999.99; // NUMERIC(12,2)

const amount = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, `${label} must be a number with up to 2 decimals`)
    .refine((v) => Number(v) <= MAX_AMOUNT, `${label} is too large`);

const id = z.coerce.number().int().positive().max(2_147_483_647);

export const pinSchema = z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits");

export const bankSchema = z.object({
  name: z.string().trim().min(1, "Enter a bank name").max(60, "Bank name is too long"),
  // Kept as a string so Postgres stores the exact decimal.
  initialBalance: amount("Balance"),
});

export const expenseSchema = z.object({
  tripId: id,
  name: z.string().trim().min(1, "Enter what you spent on").max(120, "Name is too long"),
  amount: amount("Amount").refine((v) => Number(v) > 0, "Amount must be more than 0"),
  bankId: z.coerce.number("Choose a bank").int().positive("Choose a bank").max(2_147_483_647),
  type: z.enum(EXPENSE_TYPES, "Choose a type"),
  date: z.iso.date("Enter a valid date"),
});

export const idSchema = id;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads list filters from the URL, ignoring anything invalid. */
export function parseFilters(params: Record<string, string | string[] | undefined>) {
  return {
    bankId: id.safeParse(first(params.bank)).data ?? null,
    type: z.enum(EXPENSE_TYPES).safeParse(first(params.type)).data ?? null,
  };
}
