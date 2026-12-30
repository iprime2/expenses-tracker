import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { AddBankButton } from "@/components/add-bank-button";
import { AddExpenseButton } from "@/components/add-expense-button";
import { BankCard } from "@/components/bank-card";
import { Passbook } from "@/components/passbook";
import { SpendingStrip } from "@/components/spending-strip";
import { StartHere } from "@/components/start-here";
import { TypeBreakdown } from "@/components/type-breakdown";
import { Button } from "@/components/ui/button";
import { getMoney } from "@/lib/currency";
import { getBanks, getDayTotals, getTotal, getTrackerDays, getTypeTotals } from "@/lib/data";
import { addDays, dayOfMonthIn, monthLabel, monthName, monthRange, shiftMonth, spendingBars } from "@/lib/dates";
import { todayInNepal } from "@/lib/format";
import { requireUnlockedUser } from "@/lib/session";
import { parseMonth } from "@/lib/validation";

const RECENT = 6;

export default async function OverviewPage({ searchParams }: PageProps<"/">) {
  const user = await requireUnlockedUser();
  const money = await getMoney();
  const today = todayInNepal();
  const thisMonth = today.slice(0, 7);
  const month = parseMonth((await searchParams).month) ?? thisMonth;
  const isCurrent = month === thisMonth;
  const range = monthRange(month);

  // Compare a month in progress with the same days of the month before, not all of it.
  const previous = shiftMonth(month, -1);
  const previousRange = monthRange(previous);
  const sameDay = dayOfMonthIn(previous, Number(today.slice(8)));
  const previousEnd = isCurrent ? addDays(sameDay, 1) : previousRange.to;

  const [banks, types, dayTotals, previousTotal, recent] = await Promise.all([
    getBanks(user.id, null),
    getTypeTotals(user.id, { tripId: null, ...range }),
    getDayTotals(user.id, { tripId: null, ...range }),
    getTotal(user.id, previousRange.from, previousEnd),
    getTrackerDays(user.id, null, { month }, RECENT),
  ]);
  // A linked trip can be in the main tracker before it has a bank of its own.
  if (banks.length === 0 && recent.count === 0 && previousTotal === 0) {
    return (
      <>
        <h1 className="mb-6 text-xl font-semibold">Overview</h1>
        <StartHere />
      </>
    );
  }

  const total = types.reduce((sum, t) => sum + t.total, 0);
  const difference = total - previousTotal;
  const comparedTo = isCurrent ? `by this day in ${monthName(previous)}` : `in ${monthName(previous)}`;

  return (
    <div className="space-y-8">
      <section aria-label="Month summary">
        <div className="-ml-2 flex items-center">
          <MonthLink month={previous} label="Previous month" icon={<ChevronLeft />} />
          <h1 className="min-w-36 text-center text-lg">{monthLabel(month)}</h1>
          {!isCurrent && <MonthLink month={shiftMonth(month, 1)} label="Next month" icon={<ChevronRight />} />}
        </div>
        <p className="mt-3">
          <span className="figure">{money(total)}</span> <span className="text-muted-foreground">spent</span>
        </p>
        {previousTotal > 0 && (
          <p className="mt-2 text-muted-foreground">
            {difference === 0
              ? `The same as ${comparedTo}.`
              : `${money(Math.abs(difference))} ${difference > 0 ? "more" : "less"} than ${comparedTo}.`}
          </p>
        )}
        <div className="mt-5">
          <SpendingStrip
            bars={spendingBars(dayTotals, range.from, range.to)}
            caption={`Spending by day in ${monthLabel(month)}`}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-labelledby="recent" className="order-2 lg:order-1">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="recent" className="text-lg font-semibold">
              {isCurrent ? "Recent expenses" : "Last expenses of the month"}
            </h2>
            {recent.count > recent.shown && (
              <Button asChild variant="link" className="px-0">
                <Link href={`/expenses?month=${month}`}>See all {recent.count}</Link>
              </Button>
            )}
          </div>
          {recent.count > 0 ? (
            <Passbook days={recent.days} />
          ) : (
            <div className="rounded-lg border p-6">
              <p className="mb-4 text-muted-foreground">Nothing spent in {monthLabel(month)}.</p>
              {isCurrent && <AddExpenseButton />}
            </div>
          )}
        </section>

        <div className="order-1 space-y-8 lg:order-2">
          <section aria-labelledby="banks">
            <h2 id="banks" className="mb-3 text-lg font-semibold">
              Banks
            </h2>
            {banks.length === 0 && <AddBankButton variant="secondary" />}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {banks.map((bank) => (
                <BankCard key={bank.id} bank={bank} />
              ))}
            </div>
          </section>
          {types.length > 0 && (
            <TypeBreakdown
              totals={types}
              hrefFor={(type) => `/expenses?${new URLSearchParams({ month, type })}`}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function MonthLink({ month, label, icon }: { month: string; label: string; icon: React.ReactNode }) {
  return (
    <Button asChild variant="ghost" size="icon-lg" className="text-muted-foreground">
      <Link href={`/?month=${month}`} aria-label={label} scroll={false}>
        {icon}
      </Link>
    </Button>
  );
}
