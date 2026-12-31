"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { setDefaultCurrency } from "@/app/actions";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { attempt } from "@/lib/attempt";
import { CURRENCIES, CURRENCY_NAMES, NPR_PER, type Currency } from "@/lib/constants";

const nameOf = (currency: Currency) => `${CURRENCY_NAMES[currency]} (${currency})`;

/** Saves as soon as another currency is chosen. */
export function DefaultCurrency({ currency }: { currency: Currency }) {
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(currency);

  function choose(next: Currency) {
    startTransition(async () => {
      setSelected(next);
      const result = await attempt(() => setDefaultCurrency(next));
      if (result.error) toast.error(result.error);
      else toast.success(`Default currency is now ${nameOf(next)}`);
    });
  }

  return (
    <Field className="max-w-md [&_[data-slot=native-select-wrapper]]:w-full">
      <FieldLabel htmlFor="default-currency">Default currency</FieldLabel>
      <NativeSelect
        id="default-currency"
        value={selected}
        onChange={(event) => choose(event.target.value as Currency)}
        aria-busy={pending}
        aria-describedby="default-currency-help"
        className="h-11 text-base md:text-base"
      >
        {CURRENCIES.map((option) => (
          <NativeSelectOption key={option} value={option}>
            {nameOf(option)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <FieldDescription id="default-currency-help">
        The app opens in this currency on all your devices, and new amounts start in it. Amounts you already saved keep
        their value, converted at 1 INR = {NPR_PER.INR} NPR.
      </FieldDescription>
      <FieldDescription>
        The NPR/INR switch is for a quick look. It goes back to your default the next time you unlock the app.
      </FieldDescription>
    </Field>
  );
}
