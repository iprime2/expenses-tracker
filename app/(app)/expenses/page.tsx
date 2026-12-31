import type { Metadata } from "next";
import Link from "next/link";
import { AddExpenseButton } from "@/components/add-expense-button";
import { ExpenseFilters } from "@/components/expense-filters";
import { PageHeader } from "@/components/page-header";
import { Passbook } from "@/components/passbook";
import { ShowMore } from "@/components/show-more";
import { StartHere } from "@/components/start-here";
import { Button } from "@/components/ui/button";
import { getMoney } from "@/lib/currency";
import { getBanks, getMonths, getTrackerDays } from "@/lib/data";
import { requireUnlockedUser } from "@/lib/session";
import { parseFilters, parseLimit } from "@/lib/validation";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  const user = await requireUnlockedUser();
  const money = await getMoney();
  const params = await searchParams;
  const filters = parseFilters(params);
  const limit = parseLimit(params.limit);
  const [banks, months, result] = await Promise.all([
    getBanks(user.id, null),
    getMonths(user.id),
    getTrackerDays(user.id, null, filters, limit),
  ]);
  const filtered = Object.values(filters).some((value) => value !== null);

  if (months.length === 0) {
    return (
      <>
        <PageHeader title="Expenses" />
        {banks.length === 0 ? (
          <StartHere />
        ) : (
          <div className="rounded-xl border p-6">
            <p className="mb-4 text-muted-foreground">No expenses yet. Add the first one as you spend.</p>
            <AddExpenseButton />
          </div>
        )}
      </>
    );
  }

  return (
    <div className="max-w-4xl">
      <PageHeader title="Expenses" />
      <div className="pt-1 md:pt-0">
        <ExpenseFilters filters={filters} banks={banks} months={months} search />
      </div>
      <div className="flex min-h-11 items-center justify-between gap-4 lg:my-1">
        <p role="status" className="text-muted-foreground tabular-nums">
          <span className="font-semibold text-foreground">{money(result.total)}</span> in {result.count}{" "}
          {result.count === 1 ? "expense" : "expenses"}
        </p>
        {filtered && result.count > 0 && (
          <Button asChild variant="quiet" className="h-11 px-0">
            <Link href="/expenses">Clear filters</Link>
          </Button>
        )}
      </div>
      <div>
        {result.count > 0 ? (
          <>
            <Passbook days={result.days} query={[filters, limit]} />
            <ShowMore path="/expenses" params={params} shown={result.shown} count={result.count} />
          </>
        ) : (
          <div className="mt-2 rounded-xl border p-6">
            <p className="mb-4 text-muted-foreground">No expenses match these filters.</p>
            {filtered && (
              <Button asChild variant="secondary">
                <Link href="/expenses">Clear filters</Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
