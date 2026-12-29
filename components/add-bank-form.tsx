"use client";

import { addBank } from "@/app/actions";
import { useSubmit } from "./use-submit";

export function AddBankForm() {
  const { error, pending, onSubmit } = useSubmit(addBank, (form) => form.reset());
  return (
    <form onSubmit={onSubmit} className="card space-y-3">
      <h3 className="font-medium">Add a bank</h3>
      <label className="block">
        <span className="text-sm text-muted">Bank name</span>
        <input name="name" required maxLength={60} autoComplete="off" className="field mt-1" />
      </label>
      <label className="block">
        <span className="text-sm text-muted">Initial balance (Rs)</span>
        <input
          name="initialBalance"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          required
          className="field mt-1"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Adding…" : "Add bank"}
      </button>
    </form>
  );
}
