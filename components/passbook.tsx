import { ExpenseRow } from "@/components/expense-row";
import { LinkedTripRow } from "@/components/linked-trip-row";
import { getMoney } from "@/lib/currency";
import type { TrackerDay } from "@/lib/data";
import { dayLabel } from "@/lib/dates";
import { todayInNepal } from "@/lib/format";

/** Expenses by day, with the date in the margin like a bank passbook. */
export async function Passbook({ days }: { days: TrackerDay[] }) {
  const money = await getMoney();
  const year = todayInNepal().slice(0, 4);
  return (
    <ol className="border-t">
      {days.map((day) => (
        <li key={day.date} className="border-b py-2 lg:grid lg:grid-cols-[7.5rem_minmax(0,1fr)] lg:gap-4">
          <div className="flex items-baseline justify-between py-1 pr-13 text-sm lg:block lg:py-3 lg:pr-0">
            <h3 className="font-medium">
              <time dateTime={day.date}>{dayLabel(day.date, year)}</time>
            </h3>
            <p className="text-muted-foreground tabular-nums">{money(day.total)}</p>
          </div>
          <DayLines day={day} />
        </li>
      ))}
    </ol>
  );
}

export function DayLines({ day }: { day: TrackerDay }) {
  return (
    <ul>
      {day.trips.map((trip) => (
        <LinkedTripRow key={`trip-${trip.tripId}`} trip={trip} />
      ))}
      {day.expenses.map((expense) => (
        <ExpenseRow key={expense.id} expense={expense} />
      ))}
    </ul>
  );
}
