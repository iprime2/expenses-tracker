import { CURRENCIES, NPR_PER, TIME_ZONE, type Currency } from "./constants";

// Every stored amount is in NPR. Other currencies are for typing amounts in and showing them.
const SYMBOLS: Record<Currency, string> = { NPR: "Rs ", INR: "₹" };

const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const toNPR = (amount: number, from: Currency) => cents(amount * NPR_PER[from]);
export const fromNPR = (npr: number, to: Currency) => cents(npr / NPR_PER[to]);

/** Shows an NPR amount in either currency. `whole` drops the decimals, for averages. */
export function formatMoney(npr: number, currency: Currency, { whole = false } = {}): string {
  const converted = fromNPR(Math.abs(npr), currency);
  const amount = whole ? Math.round(converted) : converted;
  const digits = amount.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${npr < 0 ? "-" : ""}${SYMBOLS[currency]}${digits}`;
}

export const isCurrency = (value: unknown): value is Currency => CURRENCIES.includes(value as Currency);

/** Today's date in Nepal as YYYY-MM-DD. Servers run in UTC, which is 5h45m behind. */
export function todayInNepal(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}
