import { TIME_ZONE } from "./constants";

const money = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function formatNPR(amount: number): string {
  const digits = Number.isInteger(amount)
    ? money.format(Math.abs(amount))
    : Math.abs(amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${amount < 0 ? "-" : ""}Rs ${digits}`;
}

/** Today's date in Nepal as YYYY-MM-DD. Servers run in UTC, which is 5h45m behind. */
export function todayInNepal(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

/** Formats a YYYY-MM-DD calendar date without shifting it across time zones. */
export function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
