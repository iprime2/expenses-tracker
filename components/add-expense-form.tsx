"use client";

import { addExpense } from "@/app/actions";
import { EXPENSE_TYPES } from "@/lib/constants";
import { useSubmit } from "./use-submit";

type Props = { tripId: number; today: string; banks: { id: number; name: string }[] };

export function AddExpenseForm({ tripId, today, banks }: Props) {
  // Keep bank, type and date so several expenses can be entered in a row.
  const { error, pending, onSubmit } = useSubmit(addExpense, (form) => {
    const name = form.elements.namedItem("name") as HTMLInputElement;
    const amount = form.elements.namedItem("amount") as HTMLInputElement;
    name.value = "";
    amount.value = "";
    name.focus();
  });

  return (
    <form onSubmit={onSubmit} className="card grid grid-cols-2 gap-3">
      <input type="hidden" name="tripId" value={tripId} />
      <label className="col-span-2">
        <span className="text-sm text-muted">What for</span>
        <input name="name" required maxLength={120} autoComplete="off" className="field mt-1" />
      </label>
      <label>
        <span className="text-sm text-muted">Amount (Rs)</span>
        <input
          name="amount"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          required
          className="field mt-1"
        />
      </label>
      <label>
        <span className="text-sm text-muted">Date</span>
        <input name="date" type="date" defaultValue={today} required className="field mt-1" />
      </label>
      <label>
        <span className="text-sm text-muted">Bank</span>
        <select name="bankId" required className="field mt-1">
          {banks.map((bank) => (
            <option key={bank.id} value={bank.id}>
              {bank.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="text-sm text-muted">Type</span>
        <select name="type" required className="field mt-1">
          {EXPENSE_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="col-span-2 text-sm text-danger">
          {error}
        </p>
      )}
      <button className="btn col-span-2" disabled={pending}>
        {pending ? "Adding…" : "Add expense"}
      </button>
    </form>
  );
}
