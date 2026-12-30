import Link from "next/link";
import { TypeIcon } from "@/components/type-icon";
import { getMoney } from "@/lib/currency";

type Props = { totals: { type: string; total: number }[]; hrefFor: (type: string) => string };

export async function TypeBreakdown({ totals, hrefFor }: Props) {
  const money = await getMoney();
  const sum = totals.reduce((s, t) => s + t.total, 0);
  const largest = totals[0]?.total ?? 0;
  return (
    <section aria-labelledby="by-type">
      <h2 id="by-type" className="text-lg font-semibold">
        By type
      </h2>
      <ul className="mt-2 -mx-2">
        {totals.map(({ type, total }) => (
          <li key={type}>
            <Link
              href={hrefFor(type)}
              className="block rounded-md px-2 py-2 transition-colors outline-none hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="flex items-center gap-2">
                <TypeIcon type={type} className="size-4 text-muted-foreground" />
                <span className="flex-1">{type}</span>
                <span className="tabular-nums">{money(total)}</span>
                <span className="w-10 text-right text-sm text-muted-foreground tabular-nums">
                  {Math.round((total / sum) * 100)}%
                </span>
              </span>
              <span className="mt-1.5 block h-1.5" aria-hidden>
                <span
                  className="block h-full min-w-1 rounded-r-[4px] bg-primary"
                  style={{ width: `${(total / largest) * 100}%` }}
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
