import { AddTypeLimit, EditTypeLimit } from "@/components/limit-button";
import { TypeIcon } from "@/components/type-icon";
import { EXPENSE_TYPES } from "@/lib/constants";
import { getMoney } from "@/lib/currency";
import type { Limit } from "@/lib/data";
import { monthName } from "@/lib/dates";
import { limitStatus } from "@/lib/limit";
import { cn } from "@/lib/utils";

type Props = {
  limits: { type: string; limit: Limit }[];
  /** What each type cost this month. */
  spent: Map<string, number>;
  month: string;
  today: string;
};

/** Types with a limit of their own, the most used up first. Only this month's can be changed. */
export async function TypeLimits({ limits, spent, month, today }: Props) {
  const money = await getMoney();
  const isCurrent = today.startsWith(month);
  const name = monthName(month);
  const free = EXPENSE_TYPES.filter((type) => !limits.some((l) => l.type === type));
  const rows = limits
    .map(({ type, limit }) => {
      const used = spent.get(type) ?? 0;
      return { type, limit, used, ...limitStatus(limit.amount, used, month, today) };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed || a.type.localeCompare(b.type));

  return (
    <section aria-labelledby="type-limits">
      <div className="flex min-h-9 items-center justify-between gap-4">
        <h2 id="type-limits" className="text-lg font-semibold">
          Limits by type
        </h2>
        {isCurrent && free.length > 0 && <AddTypeLimit month={name} types={free} />}
      </div>
      {rows.length === 0 ? (
        <p className="mt-2 text-muted-foreground">Set an amount for Food, Shopping or any other type.</p>
      ) : (
        <ul className="mt-2 -mx-2">
          {rows.map(({ type, limit, used, left, percentUsed }) => {
            const over = left < 0;
            const row = (
              <span className="block min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <TypeIcon type={type} className="size-4 text-muted-foreground" />
                  <span className="flex-1">{type}</span>
                  <span className={cn("tabular-nums", over && "text-destructive")}>
                    {money(Math.abs(left))} {over ? "over" : "left"}
                  </span>
                </span>
                <span className="mt-1.5 block h-1.5 overflow-hidden rounded-[4px] bg-secondary" aria-hidden>
                  <span
                    className={cn("block h-full", over ? "bg-destructive" : "bg-primary")}
                    style={{ width: `${Math.min(percentUsed, 100)}%` }}
                  />
                </span>
                <span className="mt-1 block text-sm text-muted-foreground tabular-nums">
                  {money(used)} spent of {money(limit.amount)}
                </span>
              </span>
            );
            return (
              <li key={type}>
                {isCurrent ? (
                  <EditTypeLimit month={name} type={type} limit={limit}>
                    {row}
                  </EditTypeLimit>
                ) : (
                  <div className="flex px-2 py-2.5">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
