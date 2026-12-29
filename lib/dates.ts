// Calendar dates are "YYYY-MM-DD" strings and months "YYYY-MM". All arithmetic is in UTC so
// that nothing shifts with the machine's time zone.

const DAY = 86_400_000;
const toDate = (date: string) => new Date(`${date}T00:00:00Z`);
const toISO = (date: Date) => date.toISOString().slice(0, 10);

export const isMonth = (value: string) => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value);

export function shiftMonth(month: string, by: number): string {
  const [year, m] = month.split("-").map(Number) as [number, number];
  return toISO(new Date(Date.UTC(year, m - 1 + by, 1))).slice(0, 7);
}

/** First day of the month, and first day of the next one (exclusive end). */
export function monthRange(month: string) {
  return { from: `${month}-01`, to: `${shiftMonth(month, 1)}-01` };
}

export const addDays = (date: string, days: number) => toISO(new Date(toDate(date).getTime() + days * DAY));

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  toDate(date).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });

export const monthLabel = (month: string) => format(`${month}-01`, { month: "long", year: "numeric" });
export const monthName = (month: string) => format(`${month}-01`, { month: "long" });
export const dateLabel = (date: string) => format(date, { day: "numeric", month: "short", year: "numeric" });
/** Adds the year only when it isn't `year`. */
export const dayLabel = (date: string, year = date.slice(0, 4)) =>
  format(date, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(date.startsWith(year) ? {} : { year: "numeric" }),
  });

export type Bar = { key: string; label: string; tick: string; total: number };

const MAX_DAILY_BARS = 62;

/**
 * One bar per day from `from` up to but not including `to`, with zeros for days without
 * spending. Longer ranges get one bar per month so that bars stay readable.
 */
export function spendingBars(totals: { date: string; total: number }[], from: string, to: string): Bar[] {
  const days = Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY);

  if (days <= MAX_DAILY_BARS) {
    const byDay = new Map(totals.map((t) => [t.date, t.total]));
    return Array.from({ length: Math.max(days, 0) }, (_, i) => {
      const key = addDays(from, i);
      return { key, label: dayLabel(key), tick: String(Number(key.slice(8))), total: byDay.get(key) ?? 0 };
    });
  }

  const byMonth = new Map<string, number>();
  for (const { date, total } of totals) {
    const month = date.slice(0, 7);
    byMonth.set(month, (byMonth.get(month) ?? 0) + total);
  }
  const bars: Bar[] = [];
  for (let month = from.slice(0, 7); `${month}-01` < to; month = shiftMonth(month, 1)) {
    bars.push({
      key: month,
      label: monthLabel(month),
      tick: format(`${month}-01`, { month: "short" }),
      total: byMonth.get(month) ?? 0,
    });
  }
  return bars;
}

/** The given day in another month, or that month's last day if it is shorter. */
export function dayOfMonthIn(month: string, day: number): string {
  const last = addDays(monthRange(month).to, -1);
  const wanted = `${month}-${String(day).padStart(2, "0")}`;
  return wanted < last ? wanted : last;
}

/** "3 Dec 2026 to 9 Dec 2026", or a single date. */
export const rangeLabel = (first: string, last: string) =>
  first === last ? dateLabel(first) : `${dateLabel(first)} to ${dateLabel(last)}`;
