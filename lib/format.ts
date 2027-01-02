import { CURRENCIES, NPR_PER, TIME_ZONE, type Currency } from "./constants";

// Every stored amount is in NPR. Other currencies are for typing amounts in and showing them.
const SYMBOLS: Record<Currency, string> = { NPR: "Rs ", INR: "₹" };

// Cut first, so that half a cent rounds up even where a float falls just short of it.
const cents = (n: number) => Math.round(Number((n * 100).toFixed(4))) / 100;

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

/** In place of an amount that is hidden. The same for every amount, so its length says nothing. */
export const maskedMoney = (currency: Currency) => `${SYMBOLS[currency]}****`;

const short = (n: number) => String(Math.round(n * 10) / 10);

/** An amount without its symbol, short enough for a calendar day: 950, 9,500, 18k, 1.2L. */
export function formatShort(npr: number, currency: Currency): string {
  const amount = Math.round(fromNPR(npr, currency));
  if (amount < 10_000) return amount.toLocaleString("en-IN");
  if (amount < 99_950) return `${short(amount / 1000)}k`;
  if (amount < 9_995_000) return `${short(amount / 100_000)}L`;
  return `${short(amount / 10_000_000)}Cr`;
}

/** A name cut to what fits on a line or two of a message. */
export const shorten = (name: string) => (name.length > 28 ? `${name.slice(0, 28).trimEnd()}…` : name);

export const isCurrency = (value: unknown): value is Currency => CURRENCIES.includes(value as Currency);

/** Today's date in Nepal as YYYY-MM-DD. Servers run in UTC, which is 5h45m behind. */
export function todayInNepal(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}
