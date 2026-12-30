import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddBankButton } from "@/components/add-bank-button";
import { AddExpenseButton } from "@/components/add-expense-button";
import { BankCard } from "@/components/bank-card";
import { ExpenseFilters } from "@/components/expense-filters";
import { Passbook } from "@/components/passbook";
import { ShowMore } from "@/components/show-more";
import { SpendingStrip } from "@/components/spending-strip";
import { StartHere } from "@/components/start-here";
import { TripMenu } from "@/components/trip-actions";
import { TripLink } from "@/components/trip-link";
import { TypeBreakdown } from "@/components/type-breakdown";
import { getMoney } from "@/lib/currency";
import { getBanks, getDayTotals, getTrackerDays, getTrips, getTypeTotals } from "@/lib/data";
import { addDays, rangeLabel, spendingBars } from "@/lib/dates";
import { requireUnlockedUser } from "@/lib/session";
import { parseFilters, parseLimit } from "@/lib/validation";

export const metadata: Metadata = { title: "Trip" };

export default async function TripPage({ params, searchParams }: PageProps<"/trips/[slug]">) {
  const user = await requireUnlockedUser();
  const money = await getMoney();
  const { slug } = await params;
  const trip = (await getTrips(user.id)).find((t) => t.slug === slug);
  if (!trip) notFound();

  const query = await searchParams;
  const { bankId, type } = parseFilters(query);
  const filters = { bankId, type, month: null, query: null };
  const [banks, types, dayTotals, result] = await Promise.all([
    getBanks(user.id, trip.id),
    getTypeTotals(user.id, { tripId: trip.id }),
    getDayTotals(user.id, { tripId: trip.id }),
    getTrackerDays(user.id, trip.id, filters, parseLimit(query.limit)),
  ]);
  const path = `/trips/${trip.slug}`;
  const { firstDate, lastDate } = trip;
  const days = dayTotals.length;

  return (
    <div className="space-y-8">
      <section aria-label="Trip summary">
        <div className="flex items-center justify-between gap-2">
          <h1 className="truncate text-lg">{trip.name}</h1>
          <TripMenu trip={trip} bankCount={banks.length} />
        </div>
        <p className="mt-2">
          <span className="figure">{money(trip.total)}</span> <span className="text-muted-foreground">spent</span>
        </p>
        {firstDate && lastDate && (
          <>
            <p className="mt-2 text-muted-foreground">
              {rangeLabel(firstDate, lastDate)}
              {days > 1 && `, about ${money(trip.total / days, { whole: true })} per spending day`}
            </p>
            <div className="mt-5">
              {/* At least a week wide, so a new trip isn't one giant bar. */}
              <SpendingStrip
                bars={spendingBars(
                  dayTotals,
                  firstDate,
                  [addDays(lastDate, 1), addDays(firstDate, 7)].sort().at(-1)!,
                )}
                caption={`Spending over time on ${trip.name}`}
              />
            </div>
          </>
        )}
        <TripLink trip={trip} />
      </section>

      {banks.length === 0 ? (
        <StartHere trip={trip} />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="space-y-8 lg:order-2">
            <section aria-labelledby="banks">
              <div className="mb-3 flex items-center justify-between gap-4">
                <h2 id="banks" className="text-lg font-semibold">
                  Trip banks
                </h2>
                <AddBankButton trip={trip} variant="secondary" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {banks.map((bank) => (
                  <BankCard key={bank.id} bank={bank} editable />
                ))}
              </div>
            </section>
            {types.length > 0 && (
              <TypeBreakdown totals={types} hrefFor={(t) => `${path}?${new URLSearchParams({ type: t })}`} />
            )}
          </div>
          <section aria-labelledby="expenses">
            <h2 id="expenses" className="mb-3 text-lg font-semibold">
              Expenses
            </h2>
            {trip.expenseCount === 0 ? (
              <div className="rounded-lg border p-6">
                <p className="mb-4 text-muted-foreground">
                  Expenses you add from this page are saved to {trip.name}.
                </p>
                <AddExpenseButton />
              </div>
            ) : (
              <>
                <ExpenseFilters filters={filters} banks={banks} />
                {(bankId || type) && result.count > 0 && (
                  <p className="mt-3 text-sm text-muted-foreground tabular-nums">
                    {money(result.total)} in {result.count} matching
                  </p>
                )}
                <div className="mt-4">
                  {result.count > 0 ? (
                    <Passbook days={result.days} />
                  ) : (
                    <p className="rounded-lg border p-6 text-muted-foreground">No expenses match these filters.</p>
                  )}
                  <ShowMore path={path} params={query} shown={result.shown} count={result.count} />
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
