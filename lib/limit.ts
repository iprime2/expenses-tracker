import { daysBetween, monthRange } from "./dates";

/** How a month stands against its limit. `today` matters only within that month. */
export function limitStatus(limit: number, spent: number, month: string, today: string) {
  const { from, to } = monthRange(month);
  // Whole paisa, as fractions would show 29 of 100 as 28%.
  const [limitPaisa, spentPaisa] = [Math.round(limit * 100), Math.round(spent * 100)];
  const left = (limitPaisa - spentPaisa) / 100;
  const isCurrent = today >= from && today < to;
  // Today still counts as a day to spend on.
  const days = daysBetween(from, to);
  const daysLeft = isCurrent ? daysBetween(today, to) : 0;
  return {
    left,
    /** Rounded down, so 100 means it really is all used. */
    percentUsed: Math.floor((spentPaisa * 100) / limitPaisa),
    /** What each remaining day can cost. Null on the last day, or with nothing left to split. */
    perDay: daysLeft > 1 && left > 0 ? left / daysLeft : null,
    /** How far through the month today is, from 0 to 1. Spending past this point is running fast. */
    elapsed: isCurrent ? (days - daysLeft + 1) / days : null,
  };
}
