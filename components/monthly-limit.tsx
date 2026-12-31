import { LimitButton } from "@/components/limit-button";
import { getMoney } from "@/lib/currency";
import type { Limit } from "@/lib/data";
import { addDays, dayLabel, monthName, monthRange } from "@/lib/dates";
import { limitStatus } from "@/lib/limit";
import { cn } from "@/lib/utils";

type Props = { limit: Limit | null; spent: number; month: string; today: string };

/** What is left of the month's limit. Only the current month's can be changed. */
export async function MonthlyLimit({ limit, spent, month, today }: Props) {
  const money = await getMoney();
  const isCurrent = today.startsWith(month);
  if (!limit) return isCurrent ? <LimitButton month={monthName(month)} /> : null;

  const { left, percentUsed, perDay, elapsed } = limitStatus(limit.amount, spent, month, today);
  const over = left < 0;
  return (
    <section aria-labelledby="limit" className="lg:w-[calc(50%-1rem)]">
      <div className="flex min-h-9 items-center justify-between gap-4">
        <h2 id="limit" className="font-semibold">
          {monthName(month)} limit
        </h2>
        {isCurrent && <LimitButton month={monthName(month)} limit={limit} />}
      </div>
      <div className="relative mt-2" aria-hidden>
        <div className="h-3 overflow-hidden rounded-[4px] bg-secondary">
          <div
            className={cn("h-full", over ? "bg-destructive" : "bg-primary")}
            style={{ width: `${Math.min(percentUsed, 100)}%` }}
          />
        </div>
        {elapsed !== null && (
          <>
            <div
              className="absolute -top-1 h-5 w-0.5 bg-foreground ring-2 ring-background"
              style={{ left: `${elapsed * 100}%`, transform: `translateX(-${elapsed * 100}%)` }}
            />
            {/* Shifted by its own share, so it never runs past either end. */}
            <div className="mt-2 flex text-xs text-muted-foreground">
              <span className="relative" style={{ left: `${elapsed * 100}%`, transform: `translateX(-${elapsed * 100}%)` }}>
                Today
              </span>
            </div>
          </>
        )}
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-4 tabular-nums">
        <p className={cn(over && "text-destructive")}>
          {money(Math.abs(left))}{" "}
          <span className={cn(!over && "text-muted-foreground")}>
            {over ? "over" : "left of"} {money(limit.amount)}
          </span>
        </p>
        <p className="text-muted-foreground">{percentUsed}% used</p>
      </div>
      {perDay !== null && perDay >= 1 && (
        <p className="mt-1 text-sm text-muted-foreground">
          You can spend about {money(perDay, { whole: true })} a day until {dayLabel(addDays(monthRange(month).to, -1))}.
        </p>
      )}
    </section>
  );
}
