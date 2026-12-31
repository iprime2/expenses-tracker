import { ExpenseRow } from "@/components/expense-row";
import { LinkedTripRow } from "@/components/linked-trip-row";
import { NewLines } from "@/components/new-lines";
import { getMoney } from "@/lib/currency";
import type { TrackerDay } from "@/lib/data";
import { dayLabel } from "@/lib/dates";
import { todayInNepal } from "@/lib/format";

/** Expenses by day, with the date in the margin like a bank passbook. `query` is what the list was asked for. */
export async function Passbook({ days, query }: { days: TrackerDay[]; query: unknown }) {
  const money = await getMoney();
  const today = todayInNepal();
  return (
    <NewLines key={JSON.stringify(query)} ids={days.flatMap((day) => day.expenses.map(({ id }) => id))}>
      <ol>
        {days.map((day) => (
          <li
            key={day.date}
            className="lg:bleed lg:grid lg:grid-cols-[7.5rem_minmax(0,1fr)] lg:gap-8 lg:border-t lg:last:border-b max-lg:not-last:mb-1"
          >
            {/* Stays at the top while its day scrolls by. */}
            <div className="bleed top-[env(safe-area-inset-top,0px)] z-1 flex h-10 items-center justify-between bg-background pt-2 max-lg:sticky md:pointer-fine:max-lg:pr-17 lg:mx-0 lg:bg-transparent lg:block lg:h-auto lg:w-auto lg:px-0 lg:py-3">
              <h3 className="text-[15px] font-semibold">
                <time dateTime={day.date}>{day.date === today ? "Today" : dayLabel(day.date, today.slice(0, 4))}</time>
              </h3>
              <p data-slot="day-total" className="text-sm text-muted-foreground tabular-nums">
                {money(day.total)}
              </p>
            </div>
            <ul className="lg:[&>li:first-child]:border-t-0">{dayLines(day)}</ul>
          </li>
        ))}
      </ol>
    </NewLines>
  );
}

/** What was spent on a day, one line each. */
export const dayLines = (day: TrackerDay) => [
  ...day.trips.map((trip) => <LinkedTripRow key={`trip-${trip.tripId}`} trip={trip} />),
  ...day.expenses.map((expense) => <ExpenseRow key={expense.id} expense={expense} />),
];
