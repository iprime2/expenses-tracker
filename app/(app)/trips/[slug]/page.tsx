import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddBankButton } from "@/components/add-bank-button";
import { AddExpenseButton } from "@/components/add-expense-button";
import { Balance, BalanceState } from "@/components/balances";
import { BankCard } from "@/components/bank-card";
import { ExpenseFilters } from "@/components/expense-filters";
import { LinkIcon } from "@/components/link-icon";
import { MoneyLeft } from "@/components/overview-cards";
import { PageHeader, pageTitle } from "@/components/page-header";
import { Passbook } from "@/components/passbook";
import { SectionHeading } from "@/components/section";
import { ShowMore } from "@/components/show-more";
import { TripCalendar } from "@/components/spending-calendar";
import { SpendingStrip } from "@/components/spending-strip";
import { Spent } from "@/components/spent";
import { StartHere } from "@/components/start-here";
import { TripMenu } from "@/components/trip-actions";
import { TripLink } from "@/components/trip-link";
import { TypeBreakdown } from "@/components/type-breakdown";
import { Button } from "@/components/ui/button";
import { getMoney } from "@/lib/currency";
import { getBanks, getDayTotals, getTrackerDays, getTrips, getTypeTotals } from "@/lib/data";
import { calendarDays, dayLabel, daysBetween, monthBars, rangeLabel, wholeWeeks } from "@/lib/dates";
import { todayInNepal } from "@/lib/format";
import { requireUnlockedUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { parseDay, parseFilters, parseLimit } from "@/lib/validation";

export const metadata: Metadata = { title: "Trip" };

// Longer trips get one bar per month instead.
const MAX_CALENDAR_DAYS = 62;

export default async function TripPage({ params, searchParams }: PageProps<"/trips/[slug]">) {
  const user = await requireUnlockedUser();
  const money = await getMoney();
  const { slug } = await params;
  const trip = (await getTrips(user.id)).find((t) => t.slug === slug);
  if (!trip) notFound();

  const query = await searchParams;
  const { bankId, type } = parseFilters(query);
  const day = parseDay(query.day);
  const filters = { bankId, type, month: null, query: null };
  const limit = parseLimit(query.limit);
  const [banks, types, dayTotals, result] = await Promise.all([
    getBanks(user.id, trip.id),
    getTypeTotals(user.id, { tripId: trip.id }),
    getDayTotals(user.id, { tripId: trip.id }),
    getTrackerDays(user.id, trip.id, { ...filters, day }, limit),
  ]);
  const path = `/trips/${trip.slug}`;
  const left = banks.reduce((sum, bank) => sum + bank.remaining, 0);
  const { firstDate, lastDate } = trip;
  const days = dayTotals.length;
  const weeks = firstDate && lastDate && wholeWeeks(firstDate, lastDate);

  return (
    // Two columns on a laptop, with the banks from the top of the second. A phone gets them after the expenses.
    <div
      className={cn(
        "space-y-8",
        banks.length > 0 &&
          "lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-8 lg:space-y-0 xl:grid-cols-[minmax(0,1fr)_22rem]",
      )}
    >
      <section aria-label="Trip summary">
        {/* The sidebar has the way back on wider screens. */}
        <PageHeader className="md:hidden">
          <Button asChild variant="ghost" className="-ml-3 h-11 gap-0 pr-3 pl-1 text-[15px] text-muted-foreground has-[>svg]:pr-3 has-[>svg]:pl-1">
            <Link href="/trips">
              <LinkIcon>
                <ChevronLeft className="size-5.5" />
              </LinkIcon>
              Trips
            </Link>
          </Button>
        </PageHeader>
        <div className="-mr-3 flex items-start justify-between gap-2 md:mr-0">
          <h1 className={cn(pageTitle, "line-clamp-2 py-2 wrap-anywhere")}>{trip.name}</h1>
          <TripMenu trip={trip} bankCount={banks.length} />
        </div>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-8 gap-y-1">
          <p>
            <Spent npr={trip.total} className="figure" /> <span className="ml-1 text-muted-foreground">spent</span>
          </p>
          {banks.length > 0 && (
            <p>
              <Balance npr={left} className="text-[28px] leading-8 font-semibold tabular-nums [font-stretch:88%]" />{" "}
              <span className="text-muted-foreground">
                <BalanceState npr={left} />
              </span>
            </p>
          )}
        </div>
        {firstDate && lastDate && weeks && (
          <>
            <p className="mt-1.5 text-[15px] leading-5 text-muted-foreground">
              {rangeLabel(firstDate, lastDate)}
              {days > 1 && `, about ${money(trip.total / days, { whole: true })} per spending day`}
            </p>
            <div className="mt-5">
              {daysBetween(firstDate, lastDate) < MAX_CALENDAR_DAYS ? (
                <TripCalendar
                  days={calendarDays(dayTotals, weeks.from, weeks.to)}
                  today={todayInNepal()}
                  path={path}
                  selected={day}
                />
              ) : (
                <SpendingStrip bars={monthBars(dayTotals, firstDate, lastDate)} caption={`Spending by month on ${trip.name}`} />
              )}
            </div>
          </>
        )}
      </section>

      {banks.length === 0 ? (
        <>
          <StartHere trip={trip} />
          <TripLink trip={trip} />
        </>
      ) : (
        <>
          <div className="lg:hidden">
            <MoneyLeft banks={banks} href="#banks" total={false} />
          </div>
          <section aria-labelledby="expenses">
            <SectionHeading id="expenses" title="Expenses" />
            {trip.expenseCount === 0 ? (
              <div className="mt-1.5 rounded-xl border p-6">
                <p className="mb-4 text-muted-foreground">
                  Expenses you add from this page are saved to {trip.name}.
                </p>
                <AddExpenseButton />
              </div>
            ) : (
              <>
                <div className="pt-1.5 pb-2 lg:pb-4">
                  <ExpenseFilters filters={filters} banks={banks} day={day} />
                </div>
                {(bankId || type || day) && (
                  <div className="-mt-2 flex min-h-11 items-center justify-between gap-4">
                    <p className="text-muted-foreground tabular-nums">
                      <Spent npr={result.total} className="font-semibold text-foreground" /> in {result.count} matching
                      {day && ` on ${dayLabel(day)}`}
                    </p>
                    <Button asChild variant="quiet" className="h-11 px-0">
                      <Link href={path} scroll={false}>
                        Show all
                      </Link>
                    </Button>
                  </div>
                )}
                <div>
                  {result.count > 0 ? (
                    <Passbook days={result.days} query={[filters, day, limit]} />
                  ) : (
                    <p className="mt-2 rounded-xl border p-6 text-muted-foreground">No expenses match these filters.</p>
                  )}
                  <ShowMore path={path} params={query} shown={result.shown} count={result.count} />
                </div>
              </>
            )}
          </section>
          <div className="space-y-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <section aria-labelledby="banks">
              <SectionHeading id="banks" title="Trip banks">
                <AddBankButton trip={trip} variant="secondary" className="-mt-2" />
              </SectionHeading>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {banks.map((bank) => (
                  <BankCard key={bank.id} bank={bank} banks={banks} />
                ))}
              </div>
            </section>
            {types.length > 0 && (
              <TypeBreakdown totals={types} hrefFor={(t) => `${path}?${new URLSearchParams({ type: t })}#expenses`} />
            )}
            <TripLink trip={trip} />
          </div>
        </>
      )}
    </div>
  );
}
