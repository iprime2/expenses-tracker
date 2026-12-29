"use client";

import { usePathname } from "next/navigation";
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from "react";
import { BankForm } from "@/components/bank-form";
import { ExpenseForm } from "@/components/expense-form";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import type { Expense } from "@/lib/data";

type Actions = { add: () => void; edit: (expense: Expense) => void };
const ExpenseDialogContext = createContext<Actions | null>(null);

export function useExpenseDialog(): Actions {
  const actions = use(ExpenseDialogContext);
  if (!actions) throw new Error("useExpenseDialog needs an ExpenseDialogProvider");
  return actions;
}

type Props = {
  banks: { id: number; name: string }[];
  trips: { id: number; name: string; slug: string }[];
  children: ReactNode;
};

/** One dialog for adding and editing, opened from anywhere in the app. */
export function ExpenseDialogProvider({ banks, trips, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [expense, setExpense] = useState<Expense>();

  const show = useCallback((next?: Expense) => {
    setExpense(next);
    setOpen(true);
  }, []);
  const actions = useMemo(() => ({ add: () => show(), edit: show }), [show]);

  const needsBank = banks.length === 0;
  const currentTrip = trips.find((trip) => pathname === `/trips/${trip.slug}`);

  return (
    <ExpenseDialogContext value={actions}>
      {children}
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title={needsBank ? "Add a bank first" : expense ? "Edit expense" : "Add expense"}
        description={needsBank ? "Every expense is paid from somewhere. You can add more later." : undefined}
      >
        {needsBank ? (
          <BankForm />
        ) : (
          <ExpenseForm
            banks={banks}
            trips={trips}
            expense={expense}
            tripId={currentTrip?.id}
            onDone={() => setOpen(false)}
          />
        )}
      </ResponsiveDialog>
    </ExpenseDialogContext>
  );
}
