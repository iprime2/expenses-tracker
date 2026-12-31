"use client";

import { usePathname } from "next/navigation";
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from "react";
import { BankForm } from "@/components/bank-form";
import { ExpenseForm } from "@/components/expense-form";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import type { Expense } from "@/lib/data";

type Actions = {
  /** Starts on today unless given another date. */
  add: (date?: string) => void;
  edit: (expense: Expense) => void;
};
const ExpenseDialogContext = createContext<Actions | null>(null);

export function useExpenseDialog(): Actions {
  const actions = use(ExpenseDialogContext);
  if (!actions) throw new Error("useExpenseDialog needs an ExpenseDialogProvider");
  return actions;
}

type Props = {
  /** Banks of every tracker. The dialog offers only the right one's. */
  banks: { id: number; name: string; tripId: number | null }[];
  trips: { id: number; name: string; slug: string }[];
  children: ReactNode;
};

/** One dialog for adding and editing, opened from anywhere in the app. */
export function ExpenseDialogProvider({ banks, trips, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [expense, setExpense] = useState<Expense>();
  const [date, setDate] = useState<string>();

  const show = useCallback((next?: Expense, on?: string) => {
    setExpense(next);
    setDate(on);
    setOpen(true);
  }, []);
  const actions = useMemo(() => ({ add: (on?: string) => show(undefined, on), edit: (next: Expense) => show(next) }), [show]);

  // New expenses go to the trip whose page is open, or else to the main tracker.
  const trip = expense
    ? trips.find(({ id }) => id === expense.tripId)
    : trips.find(({ slug }) => pathname === `/trips/${slug}`);
  const trackerBanks = banks.filter(({ tripId }) => tripId === (trip?.id ?? null));
  const needsBank = trackerBanks.length === 0;

  return (
    <ExpenseDialogContext value={actions}>
      {children}
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title={needsBank ? "Add a bank first" : expense ? "Edit expense" : trip ? `Add to ${trip.name}` : "Add expense"}
        description={
          !needsBank
            ? undefined
            : trip
              ? `${trip.name} has its own banks, separate from the main tracker.`
              : "Every expense is paid from somewhere. You can add more later."
        }
      >
        {needsBank ? (
          <BankForm tripId={trip?.id} />
        ) : (
          <ExpenseForm
            banks={trackerBanks}
            expense={expense}
            date={date}
            onDone={() => setOpen(false)}
          />
        )}
      </ResponsiveDialog>
    </ExpenseDialogContext>
  );
}
