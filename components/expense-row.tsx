"use client";

import { useState } from "react";
import { removeExpense } from "@/app/actions";
import { BankBadge, TypeBadge } from "@/components/badges";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useCurrency } from "@/components/currency";
import { useExpenseDialog } from "@/components/expense-dialog";
import { RowMenu } from "@/components/row-menu";
import type { Expense } from "@/lib/data";

export function ExpenseRow({ expense }: { expense: Expense }) {
  const { edit } = useExpenseDialog();
  const { money } = useCurrency();
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="flex items-center gap-3 py-2">
      <button
        type="button"
        onClick={() => edit(expense)}
        className="-my-1 min-w-0 flex-1 rounded-md py-1 text-left transition-colors outline-none hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="sr-only">Edit</span>
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate font-medium">{expense.name}</span>
          <span className="shrink-0 font-medium tabular-nums">{money(expense.amount)}</span>
        </span>
        <span data-slot="badges" className="mt-1 flex gap-1.5">
          <TypeBadge type={expense.type} />
          <BankBadge name={expense.bankName} color={expense.bankColor} />
        </span>
      </button>
      <RowMenu label={expense.name} onEdit={() => edit(expense)} onRemove={() => setConfirming(true)} />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${expense.name}?`}
        description={`${money(expense.amount)} goes back to ${expense.bankName}.`}
        confirmLabel="Delete expense"
        doneMessage={`Deleted ${expense.name}`}
        action={() => removeExpense(expense.id)}
      />
    </li>
  );
}
