"use client";

import { useState } from "react";
import { removeExpense } from "@/app/actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useCurrency } from "@/components/currency";
import { useExpenseDialog } from "@/components/expense-dialog";
import { RowMenu } from "@/components/row-menu";
import { TypeIcon } from "@/components/type-icon";
import type { Expense } from "@/lib/data";

export function ExpenseRow({ expense }: { expense: Expense }) {
  const { edit } = useExpenseDialog();
  const { money } = useCurrency();
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="flex items-center gap-3 py-2">
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-card text-muted-foreground">
        <TypeIcon type={expense.type} className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{expense.name}</p>
        <p className="relative flex gap-3 text-sm text-muted-foreground">
          <span className="shrink-0 max-sm:sr-only">{expense.type}</span>
          <span className="truncate">{expense.bankName}</span>
        </p>
      </div>
      <p className="shrink-0 font-medium tabular-nums">{money(expense.amount)}</p>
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
