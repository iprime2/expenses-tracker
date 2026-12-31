import { z } from "zod";
import { CURRENCIES, EXPENSE_TYPES, type ExpenseType } from "./constants";
import { isMonth } from "./dates";
import { toNPR } from "./format";

const MAX_AMOUNT = 9_999_999_999.99; // NUMERIC(12,2), in NPR
const MAX_ID = 2_147_483_647; // SERIAL

// Amounts stay strings so Postgres stores the exact decimal.
const amount = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, `${label} must be a number with up to 2 decimals`);

export const currencySchema = z.enum(CURRENCIES, "Choose NPR or INR");

export const idSchema = z.coerce.number().int().positive().max(MAX_ID);

export const pinSchema = z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits");

const date = z.iso.date("Enter a valid date").refine((v) => /^20\d{2}/.test(v), "Check the year");

/** The same for every try at saving one form, so a repeated try can't add a second row. */
const requestId = z.uuid("Reload the page and try again").optional();

export const bankSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a bank name").max(60, "Bank name is too long"),
    initialBalance: amount("Balance"),
    currency: currencySchema,
  })
  .refine((v) => toNPR(Number(v.initialBalance), v.currency) <= MAX_AMOUNT, "Balance is too large");

export const depositSchema = z
  .object({
    amount: amount("Amount").refine((v) => Number(v) > 0, "Amount must be more than 0"),
    currency: currencySchema,
    note: z.string().trim().max(120, "Note is too long"),
    date,
    requestId,
  })
  .refine((v) => toNPR(Number(v.amount), v.currency) <= MAX_AMOUNT, "Amount is too large");

export const limitSchema = z
  .object({
    amount: amount("Limit").refine((v) => Number(v) > 0, "Limit must be more than 0"),
    currency: currencySchema,
  })
  .refine((v) => toNPR(Number(v.amount), v.currency) <= MAX_AMOUNT, "Limit is too large");

const bank = (message: string) => z.coerce.number(message).int().positive(message).max(MAX_ID);

export const transferSchema = z
  .object({
    amount: amount("Amount").refine((v) => Number(v) > 0, "Amount must be more than 0"),
    currency: currencySchema,
    fromBankId: bank("Choose where the money comes from"),
    toBankId: bank("Choose where the money goes"),
    date,
    requestId,
  })
  .refine((v) => v.fromBankId !== v.toBankId, "Choose two different banks")
  .refine((v) => toNPR(Number(v.amount), v.currency) <= MAX_AMOUNT, "Amount is too large");

export const tripSchema = z.object({
  name: z.string().trim().min(1, "Enter a trip name").max(60, "Trip name is too long"),
});

const type = z.enum(EXPENSE_TYPES, "Choose a type");

/** Whose limit it is. The amount is checked by limitSchema. */
export const typeSchema = type;

/** How a linked trip appears in the main tracker. */
export const tripLinkSchema = z.object({ type, date });

export const expenseSchema = z
  .object({
    amount: amount("Amount").refine((v) => Number(v) > 0, "Amount must be more than 0"),
    currency: currencySchema,
    name: z.string().trim().min(1, "Enter what you spent on").max(120, "Name is too long"),
    type,
    bankId: z.coerce.number("Choose a bank").int().positive("Choose a bank").max(MAX_ID),
    date,
    requestId,
  })
  .refine((v) => toNPR(Number(v.amount), v.currency) <= MAX_AMOUNT, "Amount is too large");

export type Filters = {
  bankId: number | null;
  type: ExpenseType | null;
  month: string | null;
  query: string | null;
};

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads list filters from the URL, ignoring anything invalid. */
export function parseFilters(params: Params): Filters {
  return {
    bankId: idSchema.safeParse(first(params.bank)).data ?? null,
    type: z.enum(EXPENSE_TYPES).safeParse(first(params.type)).data ?? null,
    month: parseMonth(params.month),
    query: first(params.q)?.trim().slice(0, 120) || null,
  };
}

export function parseMonth(value: Params[string]): string | null {
  const month = first(value);
  return month && isMonth(month) ? month : null;
}

export const parseDay = (value: Params[string]): string | null => date.safeParse(first(value)).data ?? null;

export const PAGE_SIZE = 50;

/** How many rows to show: a multiple of the page size, grown by "Show more". */
export function parseLimit(value: Params[string]): number {
  const n = Number(first(value));
  return Number.isInteger(n) && n > PAGE_SIZE ? Math.min(n, 5000) : PAGE_SIZE;
}
