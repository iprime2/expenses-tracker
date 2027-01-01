import Link from "next/link";
import { TypeBadge } from "@/components/badges";
import { Fold } from "@/components/fold";
import { SectionHeading } from "@/components/section";
import { Spent } from "@/components/spent";
import { getMoney } from "@/lib/currency";
import { cn } from "@/lib/utils";

type Props = {
  totals: { type: string; total: number }[];
  hrefFor: (type: string) => string;
  /** How each type moved against another month. Shown in place of percentages. */
  changes?: Map<string, number>;
  /** That other month. */
  comparedWith?: string;
};

export async function TypeBreakdown({ totals, hrefFor, changes, comparedWith }: Props) {
  const money = await getMoney();
  const sum = totals.reduce((s, t) => s + t.total, 0);
  const largest = totals[0]?.total ?? 0;
  const changeLabel = (change: number) =>
    Math.abs(change) < 1 ? "no change" : `${money(Math.abs(change), { whole: true })} ${change > 0 ? "more" : "less"}`;
  const items = totals.map(({ type, total }) => (
    <li key={type} className="bleed border-t px-0">
      <Link
        href={hrefFor(type)}
        className="block px-4 pt-[11px] pb-[13px] transition-colors duration-[80ms] outline-none hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-accent"
      >
        <span className="flex items-center gap-2">
          <TypeBadge type={type} />
          <span className={cn("text-sm text-muted-foreground tabular-nums", changes && "max-[359px]:sr-only")}>
            {changes ? changeLabel(changes.get(type) ?? 0) : `${Math.round((total / sum) * 100)}%`}
          </span>
          <Spent npr={total} className="ml-auto font-medium tabular-nums" />
        </span>
        <span className="mt-[9px] block h-1.5" aria-hidden>
          <span
            className="block h-full min-w-[3px] rounded-r-[3px] bg-primary"
            style={{ width: `${(total / largest) * 100}%` }}
          />
        </span>
      </Link>
    </li>
  ));
  return (
    <section aria-labelledby="by-type">
      <SectionHeading id="by-type" title="By type">
        {changes && comparedWith && (
          <p className="text-sm text-muted-foreground max-[359px]:hidden">compared with {comparedWith}</p>
        )}
      </SectionHeading>
      <Fold items={items} first={6} label={`Show all ${items.length} types`} narrow />
    </section>
  );
}
