import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { columns } from "@/components/columns";
import { LinkIcon } from "@/components/link-icon";
import { MonthlyLimit } from "@/components/monthly-limit";
import { MoneyLeft, TripCard } from "@/components/overview-cards";
import { NewLines } from "@/components/new-lines";
import { PageHeader } from "@/components/page-header";
import { dayLines } from "@/components/passbook";
import { NavRow } from "@/components/section";
import { MonthCalendar } from "@/components/spending-calendar";
import { Spent } from "@/components/spent";
import { StartHere } from "@/components/start-here";
import { TypeLimits } from "@/components/type-limits";
import { TypeBreakdown } from "@/components/type-breakdown";
import { Button } from "@/components/ui/button";
import { getMoney } from "@/lib/currency";
import { getAllBanks, getBudgetMonths, getEverydayTotals, getLimit, getTrackerDays, getTrips, getTypeLimits } from "@/lib/data";
import {
  addDays,
  calendarDays,
  dayLabel,
  dayOfMonthIn,
  daysBetween,
  monthLabel,
  monthName,
  monthRange,
  shiftMonth,
  shortMonthLabel,
} from "@/lib/dates";
import { todayInNepal } from "@/lib/format";
import { requireUnlockedUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { parseMonth } from "@/lib/validation";

// Far more than one person adds in a month. The calendar needs every line, not a page of them.
const MONTH_LIMIT = 2000;
/** A trip stays on the overview for this long after its last expense. */
const TRIP_DAYS = 60;

const add = (totals: Map<string, number>, type: string, amount: number) =>
  totals.set(type, (totals.get(type) ?? 0) + amount);
const sum = (totals: Map<string, number>) => [...totals.values()].reduce((a, b) => a + b, 0);

export default async function OverviewPage({ searchParams }: PageProps<"/">) {
  const user = await requireUnlockedUser();
  const money = await getMoney();
  const today = todayInNepal();
  const thisMonth = today.slice(0, 7);
  const month = parseMonth((await searchParams).month) ?? thisMonth;
  const isCurrent = month === thisMonth;
  const range = monthRange(month);

  // A month in progress is compared with the same days of the month before, not all of it.
  const previous = shiftMonth(month, -1);
  const previousRange = monthRange(previous);
  const until = isCurrent ? addDays(today, 1) : range.to;
  const previousUntil = isCurrent
    ? addDays(dayOfMonthIn(previous, Number(today.slice(8))), 1)
    : previousRange.to;

  const [allBanks, trips, items, before, limit, typeLimits, budgets] = await Promise.all([
    getAllBanks(user.id),
    getTrips(user.id),
    getTrackerDays(user.id, null, { month }, MONTH_LIMIT),
    getEverydayTotals(user.id, previousRange.from, previousUntil),
    getLimit(user.id, month),
    getTypeLimits(user.id, month),
    getBudgetMonths(user.id),
  ]);
  const banks = allBanks.filter((bank) => bank.tripId === null);
  // Linked trips are already in the total.
  const trip = trips.find((t) => !t.link && t.lastDate && t.lastDate >= addDays(today, -TRIP_DAYS));
  const tripCard = trip && <TripCard trip={trip} banks={allBanks.filter((bank) => bank.tripId === trip.id)} />;

  if (banks.length === 0 && items.count === 0 && !trips.some((t) => t.link)) {
    return (
      <div>
        <PageHeader title="Overview" />
        <div className="space-y-6">
          {tripCard}
          <StartHere />
        </div>
      </div>
    );
  }

  // `everyday` leaves out linked trips and later dates, so it can be compared with last month.
  const byType = new Map<string, number>();
  const everyday = new Map<string, number>();
  for (const day of items.days) {
    for (const line of [...day.trips, ...day.expenses]) add(byType, line.type, line.amount);
    if (day.date < until) for (const { type, amount } of day.expenses) add(everyday, type, amount);
  }
  const types = [...byType]
    .map(([type, total]) => ({ type, total }))
    .filter(({ total }) => total > 0)
    .sort((a, b) => b.total - a.total || a.type.localeCompare(b.type));
  const changes =
    before && new Map([...byType.keys()].map((type) => [type, (everyday.get(type) ?? 0) - (before.get(type) ?? 0)]));

  function summary(): string | null {
    const trips = items.days.some((day) => day.trips.length > 0) ? ", not counting trips" : "";
    if (before) {
      const difference = Math.round((sum(everyday) - sum(before)) * 100) / 100;
      const then = `${isCurrent ? `by this day in ${monthName(previous)}` : `in ${monthName(previous)}`}${trips}`;
      return difference === 0
        ? `The same as ${then}.`
        : `${money(Math.abs(difference))} ${difference > 0 ? "more" : "less"} than ${then}.`;
    }
    const first = items.days.findLast((day) => day.expenses.length > 0)?.date;
    const days = first ? daysBetween(first, until) : 0;
    if (!first || days < 2) return null;
    return `About ${money(sum(everyday) / days, { whole: true })} a day since ${dayLabel(first, month.slice(0, 4))}${trips}.`;
  }
  const sentence = summary();

  return (
    <div className="flow-root">
      <NewLines key={month} ids={items.days.flatMap((day) => day.expenses.map(({ id }) => id))}>
        <MonthCalendar
          key={month}
          days={calendarDays(items.days, range.from, range.to)}
          today={today}
          initial={isCurrent ? today : (items.days[0]?.date ?? range.from)}
          lines={Object.fromEntries(items.days.map((day) => [day.date, dayLines(day)]))}
          summary={
            <>
              {/* The short month where the arrows and the controls at the right leave no room for the long one. */}
              <PageHeader className="chrome -ml-3 justify-start gap-0 md:mb-1">
                <MonthLink month={previous} label="Previous month" icon={<ChevronLeft className="size-5.5" />} />
                <h1 className="text-xl leading-none font-semibold whitespace-nowrap [font-stretch:92%]">
                  <span className={isCurrent ? "max-[374px]:hidden" : "max-[429px]:hidden"}>{monthLabel(month)}</span>
                  <span
                    className={isCurrent ? "min-[375px]:hidden" : "max-[359px]:text-base max-[359px]:[font-stretch:75%] min-[430px]:hidden"}
                  >
                    {shortMonthLabel(month)}
                  </span>
                </h1>
                {!isCurrent && <MonthLink month={shiftMonth(month, 1)} label="Next month" icon={<ChevronRight className="size-5.5" />} />}
              </PageHeader>
              {/* On a narrow phone the figures get 4 px more on each side. */}
              <div className="pt-1 max-[359px]:-mx-1">
                <section aria-label="Month summary">
                  <p>
                    <Spent npr={items.total} className="figure" /> <span className="ml-1 text-muted-foreground">spent</span>
                  </p>
                  {sentence && <p className="mt-1.5 text-[15px] leading-5 text-muted-foreground">{sentence}</p>}
                </section>
                {/* Nothing here for an earlier month without a limit. */}
                <MonthlyLimit limit={limit} spent={items.total} month={month} today={today} />
              </div>
              {budgets.includes(month) && (
                <div className="mt-3">
                  <NavRow href={`/budget?month=${month}`}>Budget for {monthName(month)}</NavRow>
                </div>
              )}
            </>
          }
        >
          {/* These are today's balances, so they would mislead next to an earlier month. */}
          {isCurrent && (
            <div className="mt-8">
              <MoneyLeft banks={banks} />
            </div>
          )}
        </MonthCalendar>
      </NewLines>

      <div className={columns.types}>
        {types.length > 0 && (
          <>
            <TypeBreakdown
              totals={types}
              changes={changes ?? undefined}
              comparedWith={monthName(previous)}
              hrefFor={(type) => `/expenses?${new URLSearchParams({ month, type })}`}
            />
            <NavRow href={`/expenses?month=${month}`}>
              See {items.count === 1 ? "the expense" : `all ${items.count} expenses`} in {monthName(month)}
            </NavRow>
          </>
        )}
      </div>
      {(isCurrent || typeLimits.length > 0) && (
        <div className={cn("space-y-8", columns.limits)}>
          <TypeLimits limits={typeLimits} spent={byType} month={month} today={today} />
          {isCurrent && tripCard}
        </div>
      )}
    </div>
  );
}

function MonthLink({ month, label, icon }: { month: string; label: string; icon: React.ReactNode }) {
  return (
    <Button asChild variant="ghost" size="icon-lg" className="size-11 text-muted-foreground">
      <Link href={`/?month=${month}`} aria-label={label} scroll={false}>
        <LinkIcon>{icon}</LinkIcon>
      </Link>
    </Button>
  );
}
