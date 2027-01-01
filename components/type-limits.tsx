import { TypeBadge } from "@/components/badges";
import { AddTypeLimit, EditTypeLimit } from "@/components/limit-button";
import { Meter } from "@/components/meter";
import { SectionHeading } from "@/components/section";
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
      <SectionHeading id="type-limits" title="Limits by type">
        {isCurrent && free.length > 0 && <AddTypeLimit month={name} types={free} />}
      </SectionHeading>
      {rows.length === 0 ? (
        <p className="bleed border-t py-3 text-muted-foreground">Set an amount for Food, Shopping or any other type.</p>
      ) : (
        <ul>
          {rows.map(({ type, limit, used, left }) => {
            const over = left < 0;
            const row = (
              <>
                <span className="mb-[9px] flex items-center justify-between gap-2">
                  <TypeBadge type={type} />
                  <span className={cn("font-medium tabular-nums", over ? "text-destructive" : left > 0 && "text-available")}>
                    {money(Math.abs(left))} {over ? "over" : "left"}
                  </span>
                </span>
                <Meter spent={used} limit={limit.amount} size="sm" />
                <span className="mt-1.5 block pr-6 text-sm text-muted-foreground tabular-nums">
                  {money(used)} spent of {money(limit.amount)}
                </span>
              </>
            );
            return (
              <li key={type} className="bleed border-t px-0">
                {isCurrent ? (
                  <EditTypeLimit month={name} type={type} limit={limit}>
                    {row}
                  </EditTypeLimit>
                ) : (
                  <div className="px-4 pt-[11px] pb-[13px]">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
