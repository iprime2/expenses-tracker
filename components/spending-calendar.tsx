"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { columns } from "@/components/columns";
import { useCurrency } from "@/components/currency";
import { useExpenseDialog } from "@/components/expense-dialog";
import { Fold } from "@/components/fold";
import { Button } from "@/components/ui/button";
import { useJustChanged } from "@/hooks/use-just-changed";
import { addDays, dayLabel, weekday, type CalendarDay } from "@/lib/dates";
import { formatShort } from "@/lib/format";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LEVELS = [
  "bg-heat-0",
  "bg-heat-1",
  "bg-heat-2",
  "bg-heat-3 text-primary-foreground",
  "bg-heat-4 text-primary-foreground",
];

// The gap between squares is inside the button, so all of it can be pressed.
const track = "group/day block h-12 min-w-0 p-px text-left outline-none md:h-14";

function Weeks({ first, children }: { first: string; children: ReactNode }) {
  return (
    // Squares line up with the text, half a gap further out. Narrow phones use the page's margin too, to keep them 44 px wide.
    <div className="chrome -mx-px grid grid-cols-7 max-[359px]:-mx-[13px]">
      {WEEKDAYS.map((name) => (
        <span key={name} className="pb-1 pl-2 text-xs leading-4 text-muted-foreground" aria-hidden>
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

type SquareProps = {
  day: CalendarDay;
  today: string;
  chosen?: boolean;
  /** Drawn as an outline while nothing is spent on it. */
  open?: boolean;
};

function Square({ day, today, chosen = false, open = false }: SquareProps) {
  const { currency, money } = useCurrency();
  const isToday = day.date === today;
  return (
    <span
      data-slot="square"
      className={cn(
        "relative block h-full rounded-md text-xs tabular-nums transition-[scale] duration-[80ms] group-active/day:scale-[0.96]",
        open && day.total === 0 ? "text-muted-foreground inset-ring inset-ring-border" : LEVELS[day.level],
        chosen && "z-1 shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--foreground)]",
        "group-focus-visible/day:z-1 group-focus-visible/day:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)]",
        "group-data-stamped/day:z-1 motion-safe:group-data-stamped/day:animate-stamp",
      )}
    >
      <span className="sr-only">
        {dayLabel(day.date)}, {day.total > 0 ? money(day.total) : "nothing spent"}
      </span>
      <span
        aria-hidden
        className={cn(
          "absolute top-[3px] left-1 min-w-4.5 px-[3px] leading-4.5 font-medium",
          isToday && "rounded-full text-center font-bold",
          isToday && (day.level > 2 ? "bg-primary-foreground text-primary" : "bg-foreground text-background"),
        )}
      >
        {Number(day.date.slice(8))}
      </span>
      {day.total > 0 && (
        <span
          aria-hidden
          className="absolute right-0.5 bottom-1 left-[7px] overflow-hidden leading-3.5 font-semibold whitespace-nowrap [font-stretch:85%]"
        >
          {formatShort(day.total, currency)}
        </span>
      )}
    </span>
  );
}

type MonthProps = {
  days: CalendarDay[];
  today: string;
  /** The day that is open at first. */
  initial: string;
  /** What was spent on each day that has anything. */
  lines: Record<string, ReactNode[]>;
  /** What goes above the calendar. */
  summary: ReactNode;
  /** What goes under the day. */
  children: ReactNode;
};

/** A month of spending. Picking a day shows what it went on, with nothing to load. */
export function MonthCalendar({ days, today, initial, lines, summary, children }: MonthProps) {
  const { money } = useCurrency();
  const { add } = useExpenseDialog();
  const [selected, setSelected] = useState(initial);
  const stamped = useJustChanged(Object.fromEntries(days.map(({ date, total }) => [date, total])), 650);
  const grid = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const day = days.find(({ date }) => date === selected)!;
  const label = dayLabel(selected, today.slice(0, 4));
  const spent = lines[selected] ?? [];

  function choose(date: string) {
    setSelected(date);
    // After the day's lines are in place. Its margins keep it clear of the bottom bar.
    requestAnimationFrame(() => {
      const section = panel.current!;
      const heading = section.firstElementChild!.getBoundingClientRect();
      const bar = parseFloat(getComputedStyle(section).scrollMarginBottom);
      if (heading.top >= 0 && heading.bottom <= window.innerHeight - bar) return;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    });
  }

  function move(event: KeyboardEvent) {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!by) return;
    event.preventDefault();
    const next = addDays(selected, by);
    if (!days.some(({ date }) => date === next)) return;
    choose(next);
    grid.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus();
  }

  return (
    <>
      <div className={columns.month}>
        {summary}
        <div ref={grid} role="group" aria-label="Spending by day" onKeyDown={move} className="mt-3.5">
          <Weeks first={days[0]!.date}>
            {days.map((d) => (
              <button
                key={d.date}
                type="button"
                data-day={d.date}
                data-stamped={stamped.includes(d.date) || undefined}
                aria-pressed={d.date === selected}
                aria-current={d.date === today ? "date" : undefined}
                // One stop for the Tab key. Arrow keys move between days.
                tabIndex={d.date === selected ? 0 : -1}
                onClick={() => choose(d.date)}
                className={track}
              >
                <Square day={d} today={today} chosen={d.date === selected} open={d.date > today} />
              </button>
            ))}
          </Weeks>
        </div>
      </div>

      <div className={columns.day}>
        <section
          ref={panel}
          aria-labelledby="day"
          aria-live="polite"
          className="mt-4 scroll-mt-2 scroll-mb-[calc(72px+env(safe-area-inset-bottom))] md:scroll-mb-2 lg:mt-0"
        >
          <div className="flex items-baseline justify-between gap-4 pb-1.5 md:pointer-fine:pr-13">
            <h2 id="day" className="text-[17px] leading-6 font-semibold">
              {selected === today ? "Today" : label}
            </h2>
            {day.total > 0 && <p className="text-[15px] text-muted-foreground tabular-nums">{money(day.total)}</p>}
          </div>
          {spent.length > 0 ? (
            <Fold key={selected} items={spent} first={5} label={`Show all ${spent.length}`} />
          ) : (
            <p className="bleed border-t py-3 text-muted-foreground">Nothing spent{selected === today ? " yet" : ""}.</p>
          )}
          <Button variant="ghost" size="row" className="border-t" onClick={() => add(selected)}>
            <Plus className="text-primary" /> Add expense {selected === today ? "today" : `on ${label}`}
          </Button>
        </section>
        {children}
      </div>
    </>
  );
}

type TripProps = { days: CalendarDay[]; today: string; path: string; selected: string | null };

/** The weeks of a trip. Picking a day filters the trip's list of expenses, and again shows them all. */
export function TripCalendar({ days, today, path, selected }: TripProps) {
  return (
    <div className="max-w-lg lg:max-w-none">
      <Weeks first={days[0]!.date}>
        {days.map((d) =>
          d.total > 0 ? (
            <Link
              key={d.date}
              href={d.date === selected ? path : `${path}?day=${d.date}#expenses`}
              scroll={d.date !== selected}
              data-day={d.date}
              aria-current={d.date === selected || undefined}
              className={track}
            >
              <Square day={d} today={today} chosen={d.date === selected} />
            </Link>
          ) : (
            <span key={d.date} data-day={d.date} className={track} aria-hidden>
              <Square day={d} today={today} open />
            </span>
          ),
        )}
      </Weeks>
    </div>
  );
}
