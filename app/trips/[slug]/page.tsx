import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lockApp, removeBank, removeExpense, signOut } from "@/app/actions";
import { AddBankForm } from "@/components/add-bank-form";
import { AddExpenseForm } from "@/components/add-expense-form";
import { ExpenseFilters } from "@/components/expense-filters";
import { RemoveButton } from "@/components/remove-button";
import { getBanks, getExpenses, getTrip, getTypeTotals, type Bank, type TypeTotal } from "@/lib/data";
import { formatDate, formatNPR, todayInNepal } from "@/lib/format";
import { requireUnlockedUser } from "@/lib/session";
import { parseFilters } from "@/lib/validation";

export const metadata: Metadata = { title: "Trip · Expense Tracker" };

export default async function TripPage({ params, searchParams }: PageProps<"/trips/[slug]">) {
  const user = await requireUnlockedUser();
  const trip = await getTrip(user.id, (await params).slug);
  if (!trip) notFound();

  const filters = parseFilters(await searchParams);
  const [banks, typeTotals, expenses] = await Promise.all([
    getBanks(user.id),
    getTypeTotals(user.id, trip.id),
    getExpenses(user.id, trip.id, filters),
  ]);
  const totalSpent = typeTotals.reduce((sum, t) => sum + t.total, 0);
  const filtered = filters.bankId !== null || filters.type !== null;
  const bankOptions = banks.map(({ id, name }) => ({ id, name }));

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-sm text-muted">{trip.name} · total spent</h1>
            <p className="text-2xl font-semibold">{formatNPR(totalSpent)}</p>
          </div>
          <div className="flex shrink-0">
            <form action={lockApp}>
              <button className="btn-quiet">Lock</button>
            </form>
            <form action={signOut}>
              <button className="btn-quiet">Sign out</button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
        <div className="space-y-6">
          {banks.length > 0 && (
            <section aria-labelledby="add-expense">
              <h2 id="add-expense" className="mb-3 text-lg font-semibold">
                Add expense
              </h2>
              <AddExpenseForm tripId={trip.id} today={todayInNepal()} banks={bankOptions} />
            </section>
          )}
          <section aria-labelledby="banks" className="space-y-3">
            <h2 id="banks" className="text-lg font-semibold">
              Banks
            </h2>
            {banks.length === 0 && (
              <p className="text-muted">Add the bank you&apos;re paying from to start tracking.</p>
            )}
            {banks.map((bank) => (
              <BankCard key={bank.id} bank={bank} />
            ))}
            <AddBankForm />
          </section>
        </div>

        <div className="space-y-6">
          {typeTotals.length > 0 && <Breakdown totals={typeTotals} totalSpent={totalSpent} />}
          <section aria-labelledby="expenses">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 id="expenses" className="text-lg font-semibold">
                Expenses
              </h2>
              <ExpenseFilters banks={bankOptions} {...filters} />
            </div>
            {filtered && expenses.length > 0 && (
              <p className="mb-3 text-sm text-muted">
                {expenses.length} matching, {formatNPR(expenses.reduce((sum, e) => sum + e.amount, 0))} in total
              </p>
            )}
            {expenses.length === 0 ? (
              <p className="card text-muted">
                {filtered ? "No expenses match these filters." : "No expenses yet."}
              </p>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
                {expenses.map((expense) => (
                  <li key={expense.id} className="flex items-center gap-2 py-3 pr-2 pl-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{expense.name}</p>
                      <p className="truncate text-sm text-muted">
                        {formatDate(expense.date)} · {expense.type} · {expense.bankName}
                      </p>
                    </div>
                    <p className="shrink-0 tabular-nums">{formatNPR(expense.amount)}</p>
                    <RemoveButton
                      label={`Delete ${expense.name}`}
                      warning={`Delete "${expense.name}" (${formatNPR(expense.amount)})?`}
                      action={removeExpense.bind(null, expense.id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </>
  );
}

function BankCard({ bank }: { bank: Bank }) {
  const n = bank.expenseCount;
  const warning =
    n === 0
      ? `Remove ${bank.name}?`
      : `${bank.name} has ${n} ${n === 1 ? "expense" : "expenses"} (${formatNPR(bank.spent)}). Removing the bank permanently deletes ${n === 1 ? "it" : "them"} too. Continue?`;
  return (
    <article className="card">
      <div className="flex items-center justify-between gap-2">
        <h3 className="truncate font-medium">{bank.name}</h3>
        <RemoveButton
          label={`Remove ${bank.name}`}
          warning={warning}
          action={removeBank.bind(null, bank.id, n)}
        />
      </div>
      <p className={`text-xl font-semibold ${bank.remaining < 0 ? "text-danger" : ""}`}>
        {formatNPR(bank.remaining)}{" "}
        <span className="text-sm font-normal text-muted">{bank.remaining < 0 ? "overspent" : "remaining"}</span>
      </p>
      <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="text-muted">Initial</dt>
          <dd>{formatNPR(bank.initialBalance)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted">Spent</dt>
          <dd>{formatNPR(bank.spent)}</dd>
        </div>
      </dl>
    </article>
  );
}

function Breakdown({ totals, totalSpent }: { totals: TypeTotal[]; totalSpent: number }) {
  const largest = totals[0]?.total ?? 0;
  return (
    <section aria-labelledby="breakdown">
      <h2 id="breakdown" className="mb-3 text-lg font-semibold">
        Spending by type
      </h2>
      <ul className="card space-y-3">
        {totals.map(({ type, total }) => (
          <li key={type}>
            <div className="flex justify-between gap-3 text-sm">
              <span>{type}</span>
              <span className="tabular-nums">
                {formatNPR(total)}{" "}
                <span className="inline-block w-10 text-right text-muted">
                  {Math.round((total / totalSpent) * 100)}%
                </span>
              </span>
            </div>
            <div className="mt-1 h-2" aria-hidden>
              <div className="h-full min-w-1 rounded-r-sm bg-accent" style={{ width: `${(total / largest) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
