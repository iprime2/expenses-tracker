import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Balance, BalanceState } from "@/components/balances";
import { Cards, Exchanges, Income, Investments, Lists, Personal, Plan, Savings, ToCheck } from "@/components/budget";
import { LinkIcon } from "@/components/link-icon";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { budgetMonth, openingMonth } from "@/lib/budget";
import { getBudgetMonths, getBudgetRows } from "@/lib/data";
import { monthLabel, shortMonthLabel } from "@/lib/dates";
import { todayInNepal } from "@/lib/format";
import { requireUnlockedUser } from "@/lib/session";
import { parseMonth } from "@/lib/validation";

export const metadata: Metadata = { title: "Budget" };

export default async function BudgetPage({ searchParams }: PageProps<"/budget">) {
  const user = await requireUnlockedUser();
  const months = await getBudgetMonths(user.id);
  const opening = openingMonth(months, todayInNepal());
  const month = parseMonth((await searchParams).month) ?? opening;

  if (!month || !opening) {
    return (
      <>
        <PageHeader title="Budget" />
        <p className="max-w-xl rounded-xl border p-6 text-muted-foreground">
          No budget yet. Once your budgeting sheet is brought in, each month’s income, plan, cards and savings show here.
        </p>
      </>
    );
  }

  const previous = months.findLast((other) => other < month);
  const next = months.find((other) => other > month);
  const header = (
    <PageHeader className="chrome -ml-3 justify-start gap-0 md:mb-1">
      <MonthLink month={previous} label="Previous month" icon={<ChevronLeft className="size-5.5" />} />
      <h1 className="text-xl leading-none font-semibold whitespace-nowrap [font-stretch:92%]">
        <span className="sr-only">Budget for </span>
        <span className="max-[429px]:hidden">{monthLabel(month)}</span>
        <span className="max-[359px]:text-base max-[359px]:[font-stretch:75%] min-[430px]:hidden">{shortMonthLabel(month)}</span>
      </h1>
      <MonthLink month={next} label="Next month" icon={<ChevronRight className="size-5.5" />} />
    </PageHeader>
  );

  if (!months.includes(month)) {
    return (
      <>
        {header}
        <div className="mt-2 max-w-xl rounded-xl border p-6">
          <p className="mb-4 text-muted-foreground">There is no budget for {monthLabel(month)}.</p>
          <Button asChild variant="secondary">
            <Link href={`/budget?month=${opening}`}>Go to {monthLabel(opening)}</Link>
          </Button>
        </div>
      </>
    );
  }

  const budget = budgetMonth(await getBudgetRows(user.id, month));
  return (
    // A key, so lists opened in one month are closed in the next.
    <div key={month}>
      {header}
      <section aria-label="Month summary" className="pt-1">
        <p>
          <Balance npr={budget.left} className="figure" />{" "}
          <span className="ml-1 text-muted-foreground">
            <BalanceState npr={budget.left} /> after the plan
          </span>
        </p>
        <p className="mt-1.5 text-[15px] leading-5 text-muted-foreground tabular-nums">
          <Balance npr={budget.now} className="font-semibold" /> in hand, from what has come in and been paid so far.
        </p>
      </section>
      <div className="mt-8 grid grid-cols-1 items-start gap-x-12 gap-y-9 lg:grid-cols-2">
        <div className="min-w-0 space-y-9">
          <ToCheck rows={budget.toCheck} />
          <Income month={budget} />
          <Plan month={budget} />
        </div>
        <div className="min-w-0 space-y-9">
          <Cards cards={budget.cards} />
          <Personal personal={budget.personal} />
          <Lists lists={budget.lists} />
          <Savings month={budget} />
          <Investments month={budget} />
          <Exchanges exchanges={budget.exchanges} />
        </div>
      </div>
    </div>
  );
}

/** Keeps its place without a month to go to, so the title doesn't move. */
function MonthLink({ month, label, icon }: { month?: string; label: string; icon: React.ReactNode }) {
  if (!month) return <span className="size-11 shrink-0" />;
  return (
    <Button asChild variant="ghost" size="icon-lg" className="size-11 text-muted-foreground">
      <Link href={`/budget?month=${month}`} aria-label={label} scroll={false}>
        <LinkIcon>{icon}</LinkIcon>
      </Link>
    </Button>
  );
}
