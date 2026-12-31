"use client";

import { useState } from "react";
import { BankBadge, TypeBadge } from "@/components/badges";
import { useCurrency } from "@/components/currency";
import { DeleteExpense } from "@/components/delete-expense";
import { useExpenseDialog } from "@/components/expense-dialog";
import { line, LineTop } from "@/components/line";
import { useIsNew } from "@/components/new-lines";
import { RowMenu } from "@/components/row-menu";
import type { Expense } from "@/lib/data";
import { cn } from "@/lib/utils";

/** Opens the expense. A mouse also gets a menu; on a phone, Edit has the delete button. */
export function ExpenseRow({ expense }: { expense: Expense }) {
  const { edit } = useExpenseDialog();
  const { money } = useCurrency();
  const [confirming, setConfirming] = useState(false);
  const isNew = useIsNew(expense.id);
  return (
    <li className={cn("bleed flex items-center border-t px-0", isNew && "motion-safe:animate-new-line")}>
      <button type="button" onClick={() => edit(expense)} className={line}>
        <span className="sr-only">Edit</span>
        <LineTop name={expense.name} amount={money(expense.amount)} />
        <span data-slot="badges" className="mt-[5px] flex gap-1.5">
          <TypeBadge type={expense.type} />
          <BankBadge name={expense.bankName} color={expense.bankColor} />
        </span>
      </button>
      <div className="hidden pr-3 md:pointer-fine:block">
        <RowMenu label={expense.name} onEdit={() => edit(expense)} onRemove={() => setConfirming(true)} />
      </div>
      <DeleteExpense expense={expense} open={confirming} onOpenChange={setConfirming} />
    </li>
  );
}
