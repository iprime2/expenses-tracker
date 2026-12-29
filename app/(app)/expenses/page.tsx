import type { Metadata } from "next";
import Link from "next/link";
import { AddExpenseButton } from "@/components/add-expense-button";
import { ExpenseFilters } from "@/components/expense-filters";
import { Passbook } from "@/components/passbook";
import { ShowMore } from "@/components/show-more";
import { StartHere } from "@/components/start-here";
import { Button } from "@/components/ui/button";
import { getBanks, getExpenseDays, getMonths, getTrips } from "@/lib/data";
import { formatNPR } from "@/lib/format";
import { requireUnlockedUser } from "@/lib/session";
import { parseFilters, parseLimit } from "@/lib/validation";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  const user = await requireUnlockedUser();
  const params = await searchParams;
  const filters = parseFilters(params);
  const [banks, trips, months, result] = await Promise.all([
    getBanks(user.id),
    getTrips(user.id),
    getMonths(user.id),
    getExpenseDays(user.id, filters, parseLimit(params.limit)),
  ]);
  const filtered = Object.values(filters).some((value) => value !== null);

  if (banks.length === 0 || months.length === 0) {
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
    <>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="text-xl font-semibold">Expenses</h1>
        <p className="text-muted-foreground tabular-nums">
          <span className="text-foreground">{formatNPR(result.total)}</span> in {result.count}{" "}
          {result.count === 1 ? "expense" : "expenses"}
        </p>
      </div>
      <ExpenseFilters filters={filters} banks={banks} trips={trips} months={months} search />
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
    </>
  );
}
