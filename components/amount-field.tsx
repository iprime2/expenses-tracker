"use client";

import { useState } from "react";
import { useCurrency } from "@/components/currency";
import { Field, FieldLabel } from "@/components/ui/field";
import { CURRENCIES, type Currency } from "@/lib/constants";
import { formatMoney, fromNPR, toNPR } from "@/lib/format";
import { focusOnMount } from "@/lib/keyboard";

type Props = {
  name: string;
  label: string;
  /** What is being edited: the stored NPR amount and the currency it was typed in. */
  initial?: { npr: number; currency: Currency };
  /** The currency a new amount starts in, if not the one shown. */
  startIn?: Currency;
  min: string;
  autoFocus?: boolean;
};

/** An amount typed in NPR or INR, with the other one shown underneath. */
export function AmountField({ name, label, initial, startIn, min, autoFocus }: Props) {
  const shown = useCurrency().currency;
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? startIn ?? shown);
  const [value, setValue] = useState(() => (initial ? String(fromNPR(initial.npr, initial.currency)) : ""));
  const other = CURRENCIES.find((c) => c !== currency)!;
  const amount = Number(value);

  return (
    <Field>
      <div className="flex items-center justify-between gap-4">
        <FieldLabel htmlFor={name}>{label}</FieldLabel>
        <div role="radiogroup" aria-label={`${label} currency`} className="flex rounded-md border p-0.5 text-sm">
          {CURRENCIES.map((option) => (
            <label
              key={option}
              className="flex h-8 pointer-coarse:h-10 cursor-pointer items-center rounded-[5px] px-3 font-medium text-muted-foreground transition-colors hover:text-foreground has-checked:bg-primary/15 has-checked:text-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="currency"
                value={option}
                checked={option === currency}
                onChange={() => setCurrency(option)}
                className="sr-only"
              />
              {option}
            </label>
          ))}
        </div>
      </div>
      <div className="flex items-baseline gap-2 border-b border-input pb-1 focus-within:border-ring">
        <span className="text-2xl text-muted-foreground" aria-hidden>
          {currency === "NPR" ? "Rs" : "₹"}
        </span>
        <input
          id={name}
          name={name}
          type="number"
          inputMode="decimal"
          min={min}
          step="0.01"
          placeholder="0"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          required
          ref={autoFocus ? focusOnMount : undefined}
          className="w-full min-w-0 [appearance:textfield] bg-transparent text-4xl font-semibold tabular-nums outline-none placeholder:text-muted-foreground/50 [&::-webkit-inner-spin-button]:appearance-none"
        />
        <output htmlFor={name} className="shrink-0 text-muted-foreground tabular-nums">
          {amount > 0 && `= ${formatMoney(toNPR(amount, currency), other)}`}
        </output>
      </div>
    </Field>
  );
}
