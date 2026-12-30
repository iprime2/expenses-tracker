"use client";

import { useState } from "react";
import { useCurrency } from "@/components/currency";
import type { Bar } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** Spending over time, one bar per day (or month). Point at or tap a bar to read it. */
export function SpendingStrip({ bars, caption }: { bars: Bar[]; caption: string }) {
  const { money } = useCurrency();
  const [active, setActive] = useState<string>();
  const highest = bars.reduce<Bar | undefined>((best, bar) => (bar.total > (best?.total ?? 0) ? bar : best), undefined);
  if (!highest) return null;

  const current = bars.find((bar) => bar.key === active);
  const everyNth = Math.ceil(bars.length / 11);

  return (
    <figure>
      <figcaption className="sr-only">{caption}</figcaption>
      <p className="h-6 text-sm text-muted-foreground" aria-hidden>
        {current ? current.label : `Highest: ${highest.label}`}
        <span className="ml-2 text-foreground tabular-nums">{money((current ?? highest).total)}</span>
      </p>
      <div className="mt-1 flex h-28 md:h-36" onPointerLeave={() => setActive(undefined)} aria-hidden>
        {bars.map((bar) => (
          <div
            key={bar.key}
            data-day={bar.key}
            onPointerEnter={() => setActive(bar.key)}
            onPointerDown={() => setActive(bar.key)}
            className="flex h-full max-w-14 min-w-0 flex-1 items-end border-b border-input px-px"
          >
            {bar.total > 0 && (
              <div
                className={cn(
                  "min-h-1 w-full rounded-t-[4px] bg-primary transition-opacity",
                  current && current.key !== bar.key && "opacity-40",
                )}
                style={{ height: `${(bar.total / highest.total) * 100}%` }}
              />
            )}
          </div>
        ))}
      </div>
      <div className="mt-1 flex text-xs text-muted-foreground tabular-nums" aria-hidden>
        {bars.map((bar, i) => (
          <span key={bar.key} className="max-w-14 min-w-0 flex-1 text-center whitespace-nowrap">
            {i % everyNth === 0 && <span className="inline-flex w-0 justify-center">{bar.tick}</span>}
          </span>
        ))}
      </div>
      <ul className="sr-only">
        {bars
          .filter((bar) => bar.total > 0)
          .map((bar) => (
            <li key={bar.key}>
              {bar.label}: {money(bar.total)}
            </li>
          ))}
      </ul>
    </figure>
  );
}
