import { removeExpense } from "@/app/actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useCurrency } from "@/components/currency";
import type { Expense } from "@/lib/data";
import { shorten } from "@/lib/format";

type Props = {
  expense: Expense;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
};

/** Asks before deleting an expense, from its row's menu or from Edit. */
export function DeleteExpense({ expense, ...dialog }: Props) {
  const { money } = useCurrency();
  return (
    <ConfirmDialog
      {...dialog}
      title={`Delete ${expense.name}?`}
      description={`${money(expense.amount)} goes back to ${expense.bankName}.`}
      confirmLabel="Delete expense"
      doneMessage={`Deleted ${shorten(expense.name)}`}
      action={() => removeExpense(expense.id)}
    />
  );
}
