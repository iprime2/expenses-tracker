"use client";

import { createContext, use, useOptimistic, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { setCurrency } from "@/app/actions";
import { attempt } from "@/lib/attempt";
import { CURRENCIES, type Currency } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const CurrencyContext = createContext<Currency>("NPR");

export function CurrencyProvider({ currency, children }: { currency: Currency; children: ReactNode }) {
  return <CurrencyContext value={currency}>{children}</CurrencyContext>;
}

/** The currency amounts are shown in, and a formatter for NPR amounts. */
export function useCurrency() {
  const currency = use(CurrencyContext);
  return { currency, money: (npr: number) => formatMoney(npr, currency) };
}

/** Shows every amount in the app in NPR or INR. */
export function CurrencySwitch({ className }: { className?: string }) {
  const { currency } = useCurrency();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(currency);

  function choose(next: Currency) {
    if (next === selected) return;
    startTransition(async () => {
      setSelected(next);
      const result = await attempt(() => setCurrency(next));
      if (result.error) toast.error(result.error);
    });
  }

  return (
    <div
      role="group"
      aria-label="Show amounts in"
      aria-busy={pending}
      className={cn("grid grid-cols-2 rounded-md border p-0.5 text-sm", className)}
    >
      {CURRENCIES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === selected}
          onClick={() => choose(option)}
          className={cn(
            "h-8 rounded-[5px] px-3 pointer-coarse:h-10 font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
            option === selected && "bg-secondary text-foreground",
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
