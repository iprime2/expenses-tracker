"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useCurrency } from "@/components/currency";
import { useExpenseDialog } from "@/components/expense-dialog";
import { Button } from "@/components/ui/button";
import { addDays, dayLabel, weekday, type CalendarDay } from "@/lib/dates";
import { formatShort } from "@/lib/format";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LEVELS = [
  "bg-heat-0 text-foreground",
  "bg-heat-1 text-foreground",
  "bg-heat-2 text-foreground",
  "bg-heat-3 text-primary-foreground",
  "bg-heat-4 text-primary-foreground",
];

const cell = "relative flex h-14 min-w-0 flex-col justify-between rounded-md px-1 py-1 text-left min-[360px]:px-1.5";
const interactive = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60";
const picked = "ring-2 ring-foreground ring-offset-2 ring-offset-background focus-visible:ring-foreground";
const look = (day: CalendarDay, muted: boolean) =>
  muted && day.total === 0 ? "border border-border text-muted-foreground" : LEVELS[day.level];

function Weeks({ first, children }: { first: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-7 gap-1">
      {WEEKDAYS.map((name) => (
        <span key={name} className="pb-0.5 pl-1 text-xs min-[360px]:pl-1.5 text-muted-foreground" aria-hidden>
          {name}
        </span>
      ))}
      {Array.from({ length: weekday(first) }, (_, i) => (
        <span key={i} />
      ))}
      {children}
    </div>
  );
}

function DayFace({ day, today }: { day: CalendarDay; today: string }) {
  const { currency, money } = useCurrency();
  return (
    <>
      <span className="sr-only">
        {dayLabel(day.date)}, {day.total > 0 ? money(day.total) : "nothing spent"}
      </span>
      <span aria-hidden className={cn("text-xs tabular-nums", day.date === today && "font-bold underline underline-offset-2")}>
        {Number(day.date.slice(8))}
      </span>
      {day.total > 0 && (
        <span aria-hidden className="text-[11px] leading-none font-semibold [font-stretch:85%] sm:text-xs sm:[font-stretch:100%]">
          {formatShort(day.total, currency)}
        </span>
      )}
    </>
  );
}

function Legend() {
  return (
    <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground" aria-hidden>
      <span className="mr-1">Less</span>
      {LEVELS.map((level) => (
        <span key={level} className={cn("size-3.5 rounded-[4px]", level)} />
      ))}
      <span className="ml-1">More spent</span>
    </p>
  );
}

type MonthProps = {
  days: CalendarDay[];
  today: string;
  /** The day that is open at first. */
  initial: string;
  /** What was spent on each day that has anything. */
  lines: Record<string, ReactNode>;
};

/** A month of spending. Picking a day shows what it went on, with nothing to load. */
export function MonthCalendar({ days, today, initial, lines }: MonthProps) {
  const { money } = useCurrency();
  const { add } = useExpenseDialog();
  const [selected, setSelected] = useState(initial);
  const grid = useRef<HTMLDivElement>(null);
  const day = days.find(({ date }) => date === selected)!;
  const label = dayLabel(selected, today.slice(0, 4));

  function move(event: KeyboardEvent) {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!by) return;
    event.preventDefault();
    const next = addDays(selected, by);
    if (!days.some(({ date }) => date === next)) return;
    setSelected(next);
    grid.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus();
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div>
        <div ref={grid} role="group" aria-label="Spending by day" onKeyDown={move}>
          <Weeks first={days[0]!.date}>
            {days.map((d) => (
              <button
                key={d.date}
                type="button"
                data-day={d.date}
                aria-pressed={d.date === selected}
                aria-current={d.date === today ? "date" : undefined}
                // One stop for the Tab key. Arrow keys move between days.
                tabIndex={d.date === selected ? 0 : -1}
                onClick={() => setSelected(d.date)}
                className={cn(cell, interactive, look(d, d.date > today), d.date === selected && picked)}
              >
                <DayFace day={d} today={today} />
              </button>
            ))}
          </Weeks>
        </div>
        <Legend />
      </div>

      <section aria-labelledby="day" aria-live="polite">
        <div className="flex items-baseline justify-between gap-4 border-b pb-3">
          <h2 id="day" className="text-lg font-semibold">
            {selected === today ? "Today" : label}
          </h2>
          {day.total > 0 && <p className="text-lg font-semibold tabular-nums">{money(day.total)}</p>}
        </div>
        <div className="py-2">
          {lines[selected] ?? (
            <p className="py-2 text-muted-foreground">Nothing spent{selected === today ? " yet" : ""}.</p>
          )}
        </div>
        <Button variant="secondary" size="lg" className="w-full" onClick={() => add(selected)}>
          Add expense {selected === today ? "today" : `on ${label}`}
        </Button>
      </section>
    </div>
  );
}

type TripProps = { days: CalendarDay[]; today: string; path: string; selected: string | null };

/** The weeks of a trip. Picking a day filters the trip's list of expenses, and again shows them all. */
export function TripCalendar({ days, today, path, selected }: TripProps) {
  return (
    <div className="max-w-lg">
      <Weeks first={days[0]!.date}>
        {days.map((d) =>
          d.total > 0 ? (
            <Link
              key={d.date}
              href={d.date === selected ? path : `${path}?day=${d.date}#expenses`}
              scroll={d.date !== selected}
              data-day={d.date}
              aria-current={d.date === selected || undefined}
              className={cn(cell, interactive, look(d, false), d.date === selected && picked)}
            >
              <DayFace day={d} today={today} />
            </Link>
          ) : (
            <span key={d.date} data-day={d.date} className={cn(cell, look(d, true))} aria-hidden>
              <DayFace day={d} today={today} />
            </span>
          ),
        )}
      </Weeks>
      <Legend />
    </div>
  );
}
