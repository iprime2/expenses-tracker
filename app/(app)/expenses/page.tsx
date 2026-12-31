import type { Metadata } from "next";
import Link from "next/link";
import { AddExpenseButton } from "@/components/add-expense-button";
import { ExpenseFilters } from "@/components/expense-filters";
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
  const [banks, months, result] = await Promise.all([
    getBanks(user.id, null),
    getMonths(user.id),
    getTrackerDays(user.id, null, filters, parseLimit(params.limit)),
  ]);
  const filtered = Object.values(filters).some((value) => value !== null);

  if (months.length === 0) {
    return (
      <>
        <h1 className="mb-6 text-xl font-semibold">Expenses</h1>
        {banks.length === 0 ? (
          <StartHere />
        ) : (
          <div className="rounded-lg border p-6">
            <p className="mb-4 text-muted-foreground">No expenses yet. Add the first one as you spend.</p>
            <AddExpenseButton />
          </div>
        )}
      </>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="text-xl font-semibold">Expenses</h1>
        <p role="status" className="text-muted-foreground tabular-nums">
          <span className="text-foreground">{money(result.total)}</span> in {result.count}{" "}
          {result.count === 1 ? "expense" : "expenses"}
        </p>
      </div>
      <ExpenseFilters filters={filters} banks={banks} months={months} search />
      {filtered && result.count > 0 && (
        <Button asChild variant="link" className="mt-1 px-0">
          <Link href="/expenses">Clear filters</Link>
        </Button>
      )}
      <div className="mt-5">
        {result.count > 0 ? (
          <>
            <Passbook days={result.days} />
            <ShowMore path="/expenses" params={params} shown={result.shown} count={result.count} />
          </>
        ) : (
          <div className="rounded-lg border p-6">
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
