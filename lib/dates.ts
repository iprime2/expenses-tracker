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
export const shortMonthLabel = (month: string) => format(`${month}-01`, { month: "short", year: "numeric" });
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

export const daysBetween = (from: string, to: string) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY);

type DayTotal = { date: string; total: number };

/** A day of a calendar. `level` is 0 for nothing spent, then 1 to 4 for the month's cheapest to dearest days. */
export type CalendarDay = DayTotal & { level: 0 | 1 | 2 | 3 | 4 };

/**
 * Every day from `from` up to but not including `to`. Days are ranked against each other rather
 * than scaled by amount, because one big day would make all the others look the same.
 */
export function calendarDays(totals: DayTotal[], from: string, to: string): CalendarDay[] {
  const byDay = new Map(totals.map((t) => [t.date, t.total]));
  const days = Array.from({ length: Math.max(daysBetween(from, to), 0) }, (_, i) => addDays(from, i));
  const spent = days.map((day) => byDay.get(day) ?? 0).filter((total) => total > 0);
  return days.map((date) => {
    const total = byDay.get(date) ?? 0;
    const rank = spent.filter((other) => other <= total).length / spent.length;
    return { date, total, level: (total > 0 ? Math.ceil(rank * 4) : 0) as CalendarDay["level"] };
  });
}

/** 0 for Sunday, which starts the week in Nepal and India. */
export const weekday = (date: string) => toDate(date).getUTCDay();

/** The Sunday-to-Saturday weeks that cover two dates, as a start and an exclusive end. */
export const wholeWeeks = (first: string, last: string) => ({
  from: addDays(first, -weekday(first)),
  to: addDays(last, 7 - weekday(last)),
});

export type Bar = { key: string; label: string; tick: string; total: number };

/** One bar per month from the month of `first` to the month of `last`. */
export function monthBars(totals: DayTotal[], first: string, last: string): Bar[] {
  const byMonth = new Map<string, number>();
  for (const { date, total } of totals) {
    const month = date.slice(0, 7);
    byMonth.set(month, (byMonth.get(month) ?? 0) + total);
  }
  const bars: Bar[] = [];
  for (let month = first.slice(0, 7); month <= last.slice(0, 7); month = shiftMonth(month, 1)) {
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
