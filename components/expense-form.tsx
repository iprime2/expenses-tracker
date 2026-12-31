"use client";

import { useState } from "react";
import { toast } from "sonner";
import { addExpense, updateExpense } from "@/app/actions";
import { AmountField } from "@/components/amount-field";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useSubmit } from "@/hooks/use-submit";
import { EXPENSE_TYPES, type Currency } from "@/lib/constants";
import type { Expense } from "@/lib/data";
import { formatMoney, todayInNepal, toNPR } from "@/lib/format";
import { cn } from "@/lib/utils";

type Option = { id: number; name: string };
type Props = {
  /** Banks of the tracker the expense belongs to. */
  banks: Option[];
  /** That tracker's trip, or null for the main one. */
  tripId: number | null;
  expense?: Expense;
  /** For a new expense. Today if left out. */
  date?: string;
  onDone: () => void;
};

// Each tracker has its own banks, so each remembers its own.
const lastBankKey = (tripId: number | null) => (tripId === null ? "last-bank" : `last-bank-${tripId}`);

function lastBank(banks: Option[], tripId: number | null): number | undefined {
  try {
    const saved = Number(localStorage.getItem(lastBankKey(tripId)));
    return banks.find((b) => b.id === saved)?.id;
  } catch {
    return undefined; // Storage can be blocked. The first bank is a fine default.
  }
}

const control = "h-11 text-base md:text-base";

// Only ever rendered in the browser, inside an open dialog.
export function ExpenseForm({ banks, tripId, expense, date, onDone }: Props) {
  const [defaultBank] = useState(() => expense?.bankId ?? lastBank(banks, tripId) ?? banks[0]?.id);
  const { error, pending, onSubmit } = useSubmit(
    expense ? updateExpense.bind(null, expense.id) : addExpense,
    (form) => {
      const data = new FormData(form);
      const currency = data.get("currency") as Currency;
      try {
        localStorage.setItem(lastBankKey(tripId), String(data.get("bankId")));
      } catch {}
      toast.success(
        expense
          ? "Expense saved"
          : `Added ${data.get("name")}, ${formatMoney(toNPR(Number(data.get("amount")), currency), currency)}`,
      );
      onDone();
    },
  );

  return (
    <form onSubmit={onSubmit} className="grid gap-5 [&_[data-slot=native-select-wrapper]]:w-full">
      <AmountField
        name="amount"
        label="Amount"
        initial={expense && { npr: expense.amount, currency: expense.currency }}
        min="0.01"
        autoFocus
      />

      <Field>
        <FieldLabel htmlFor="name">What for</FieldLabel>
        <Input
          id="name"
          name="name"
          defaultValue={expense?.name}
          required
          maxLength={120}
          autoComplete="off"
          className={control}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="type">Type</FieldLabel>
        {/* Starts empty so a quick save can't file everything under the first type. */}
        <NativeSelect
          id="type"
          name="type"
          defaultValue={expense?.type ?? ""}
          required
          className={cn(control, "invalid:text-muted-foreground")}
        >
          <NativeSelectOption value="" disabled>
            Choose a type
          </NativeSelectOption>
          {EXPENSE_TYPES.map((type) => (
            <NativeSelectOption key={type} value={type}>
              {type}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel htmlFor="bankId">Bank</FieldLabel>
          <NativeSelect id="bankId" name="bankId" defaultValue={defaultBank} required className={control}>
            {banks.map((bank) => (
              <NativeSelectOption key={bank.id} value={bank.id}>
                {bank.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="date">Date</FieldLabel>
          <Input
            id="date"
            name="date"
            type="date"
            defaultValue={expense?.date ?? date ?? todayInNepal()}
            required
            className={control}
          />
        </Field>
      </div>

      {error && <FieldError>{error}</FieldError>}
      <Button size="lg" className="h-11 text-base" disabled={pending}>
        {pending ? "Saving…" : expense ? "Save expense" : "Add expense"}
      </Button>
    </form>
  );
}
