"use client";

import { submitPin } from "@/app/actions";
import { useSubmit } from "./use-submit";

function PinInput({ name, label, autoFocus }: { name: string; label: string; autoFocus?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm text-muted">{label}</span>
      <input
        name={name}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        pattern="\d{4}"
        title="4 digits"
        maxLength={4}
        required
        autoFocus={autoFocus}
        className="field mt-1 text-center text-2xl tracking-[0.5em]"
      />
    </label>
  );
}

export function PinForm({ isNew }: { isNew: boolean }) {
  const { error, pending, onSubmit } = useSubmit(submitPin);
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <PinInput name="pin" label="PIN" autoFocus />
      {isNew && <PinInput name="confirm" label="Repeat PIN" />}
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Checking…" : isNew ? "Set PIN" : "Unlock"}
      </button>
    </form>
  );
}
