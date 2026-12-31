"use client";

import { useState } from "react";
import { switchBox, switchFace, switchOption, useCurrency } from "@/components/currency";
import { Field, FieldLabel } from "@/components/ui/field";
import { CURRENCIES, NPR_PER, type Currency } from "@/lib/constants";
import { formatMoney, fromNPR, toNPR } from "@/lib/format";
import { focusOnMount } from "@/lib/keyboard";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  label: string;
  /** Leaves the label to screen readers. */
  hideLabel?: boolean;
  /** What is being edited: the stored NPR amount and the currency it was typed in. */
  initial?: { npr: number; currency: Currency };
  /** The currency a new amount starts in, if not the one shown. */
  startIn?: Currency;
  min: string;
  autoFocus?: boolean;
};

const equals = (npr: number, first: Currency, second: Currency) => `${formatMoney(npr, first)} = ${formatMoney(npr, second)}`;

/** Smaller as the number gets longer, so it stays clear of the currency switch on a narrow phone. */
const textSize = (length: number) =>
  length > 10 ? "text-[28px]" : length > 8 ? "text-[34px]" : length > 6 ? "text-[40px]" : "text-5xl";

/** An amount typed in NPR or INR. The line under it reads it back in both, grouped, to check the zeros of a large one. */
export function AmountField({ name, label, hideLabel, initial, startIn, min, autoFocus }: Props) {
  const shown = useCurrency().currency;
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? startIn ?? shown);
  const [value, setValue] = useState(() => (initial ? String(fromNPR(initial.npr, initial.currency)) : ""));
  const other = CURRENCIES.find((c) => c !== currency)!;
  const amount = Number(value);

  return (
    <Field className="gap-1">
      <FieldLabel htmlFor={name} className={cn(hideLabel && "sr-only")}>
        {label}
      </FieldLabel>
      <div className="border-b border-input pb-1.5 has-[[type=number]:focus]:border-ring has-[[type=number]:focus]:shadow-[0_2px_0_-1px_var(--ring)] has-[[type=number]:user-invalid]:border-destructive! has-[[type=number]:user-invalid]:shadow-[0_2px_0_-1px_var(--destructive)]!">
        <div className="flex h-13 items-center gap-3">
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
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
              className={cn(
                "h-13 w-full min-w-0 [appearance:textfield] bg-transparent leading-[52px] font-semibold tracking-[-0.01em] tabular-nums caret-primary outline-none [font-stretch:82%] placeholder:text-muted-foreground [&::-webkit-inner-spin-button]:appearance-none",
                textSize(value.length),
              )}
            />
          </div>
          <div role="radiogroup" aria-label={`${label} currency`} className={switchBox}>
            {CURRENCIES.map((option) => (
              <label key={option} className={switchOption}>
                <input
                  type="radio"
                  name="currency"
                  value={option}
                  checked={option === currency}
                  onChange={() => setCurrency(option)}
                  className="sr-only"
                />
                <span className={switchFace}>{option}</span>
              </label>
            ))}
          </div>
        </div>
        <output htmlFor={name} className="block h-5 truncate text-sm leading-5 text-muted-foreground tabular-nums">
          {amount > 0 ? equals(toNPR(amount, currency), currency, other) : equals(NPR_PER.INR, "INR", "NPR")}
        </output>
      </div>
    </Field>
  );
}
