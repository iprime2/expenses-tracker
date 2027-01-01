import { LimitButton } from "@/components/limit-button";
import { Meter } from "@/components/meter";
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
  if (!limit) {
    if (!isCurrent) return null;
    return (
      // Its row keeps to the page's own margin.
      <div className="max-[359px]:px-1">
        <LimitButton month={monthName(month)} />
      </div>
    );
  }

  const { left, percentUsed, perDay, elapsed } = limitStatus(limit.amount, spent, month, today);
  const over = left < 0;
  return (
    <section aria-labelledby="limit" className="mt-3.5">
      <h2 id="limit" className="sr-only">
        {monthName(month)} limit
      </h2>
      <div className="mb-2 flex items-baseline justify-between gap-3 tabular-nums">
        <p className={over ? "text-destructive" : "text-muted-foreground"}>
          <span className={cn("font-semibold", !over && (left > 0 ? "text-available" : "text-foreground"))}>
            {money(Math.abs(left))}
            {over && " over"}
          </span>{" "}
          {!over && "left of "}
          {money(limit.amount)}
        </p>
        <p className="shrink-0 text-muted-foreground">{percentUsed}% used</p>
      </div>
      <Meter spent={spent} limit={limit.amount} elapsed={elapsed} />
      {isCurrent && (
        <div className="mt-0.5 flex min-h-6 items-center justify-between gap-4 text-sm">
          <p className="text-muted-foreground tabular-nums">
            {perDay !== null &&
              perDay >= 1 &&
              `About ${money(perDay, { whole: true })} a day until ${dayLabel(addDays(monthRange(month).to, -1))}.`}
          </p>
          <LimitButton month={monthName(month)} limit={limit} />
        </div>
      )}
    </section>
  );
}
