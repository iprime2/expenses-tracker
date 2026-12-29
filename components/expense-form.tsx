"use client";

import { useState } from "react";
import { toast } from "sonner";
import { addExpense, updateExpense } from "@/app/actions";
import { TypeIcon } from "@/components/type-icon";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useSubmit } from "@/hooks/use-submit";
import { EXPENSE_TYPES } from "@/lib/constants";
import type { Expense } from "@/lib/data";
import { formatNPR, todayInNepal } from "@/lib/format";

type Option = { id: number; name: string };
type Props = {
  banks: Option[];
  trips: Option[];
  expense?: Expense;
  /** Trip to preselect for a new expense. */
  tripId?: number;
  onDone: () => void;
};

const LAST_BANK = "last-bank";

function lastBank(banks: Option[]): number | undefined {
  try {
    const saved = Number(localStorage.getItem(LAST_BANK));
    return banks.find((b) => b.id === saved)?.id;
  } catch {
    return undefined; // Storage can be blocked. The first bank is a fine default.
  }
}

const control = "h-11 text-base md:text-base";

// Only ever rendered in the browser, inside an open dialog.
export function ExpenseForm({ banks, trips, expense, tripId, onDone }: Props) {
  const [defaultBank] = useState(() => expense?.bankId ?? lastBank(banks) ?? banks[0]?.id);
  const { error, pending, onSubmit } = useSubmit(
    expense ? updateExpense.bind(null, expense.id) : addExpense,
    (form) => {
      const data = new FormData(form);
      try {
        localStorage.setItem(LAST_BANK, String(data.get("bankId")));
      } catch {}
      toast.success(
        expense ? "Expense saved" : `Added ${data.get("name")}, ${formatNPR(Number(data.get("amount")))}`,
      );
      onDone();
    },
  );

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <Field>
        <FieldLabel htmlFor="amount">Amount</FieldLabel>
        <div className="flex items-baseline gap-2 border-b border-input pb-1 focus-within:border-ring">
          <span className="text-2xl text-muted-foreground" aria-hidden>
            Rs
          </span>
          <input
            id="amount"
            name="amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            placeholder="0"
            defaultValue={expense?.amount}
            required
            autoFocus
            className="w-full min-w-0 [appearance:textfield] bg-transparent text-4xl font-semibold tabular-nums outline-none placeholder:text-muted-foreground/50 [&::-webkit-inner-spin-button]:appearance-none"
          />
        </div>
      </Field>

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

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Type</legend>
        <div className="grid grid-cols-4 gap-2">
          {EXPENSE_TYPES.map((type) => (
            <label
              key={type}
              className="flex cursor-pointer flex-col items-center gap-1 rounded-md border border-border py-2 text-sm text-muted-foreground transition-colors hover:text-foreground has-checked:border-primary has-checked:bg-primary/10 has-checked:text-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="type"
                value={type}
                defaultChecked={type === (expense?.type ?? EXPENSE_TYPES[0])}
                className="sr-only"
              />
              <TypeIcon type={type} className="size-5" />
              {type}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-4 [&_[data-slot=native-select-wrapper]]:w-full">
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
            defaultValue={expense?.date ?? todayInNepal()}
            required
            className={control}
          />
        </Field>
        <Field className="col-span-2">
          <FieldLabel htmlFor="tripId">Trip</FieldLabel>
          <NativeSelect
            id="tripId"
            name="tripId"
            defaultValue={(expense ? expense.tripId : tripId) ?? ""}
            className={control}
          >
            <NativeSelectOption value="">Not part of a trip</NativeSelectOption>
            {trips.map((trip) => (
              <NativeSelectOption key={trip.id} value={trip.id}>
                {trip.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>

      {error && <FieldError>{error}</FieldError>}
      <Button size="lg" className="h-11 text-base" disabled={pending}>
        {pending ? "Saving…" : expense ? "Save expense" : "Add expense"}
      </Button>
    </form>
  );
}
