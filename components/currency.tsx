"use client";

import { createContext, use, useMemo, useOptimistic, useRef, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { setCurrency, setDefaultCurrency } from "@/app/actions";
import { attempt } from "@/lib/attempt";
import { CURRENCIES, type Currency } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const CurrencyContext = createContext<{ shown: Currency; usual: Currency }>({ shown: "NPR", usual: "NPR" });

type ProviderProps = { currency: Currency; defaultCurrency: Currency; children: ReactNode };

export function CurrencyProvider({ currency, defaultCurrency, children }: ProviderProps) {
  const value = useMemo(() => ({ shown: currency, usual: defaultCurrency }), [currency, defaultCurrency]);
  return <CurrencyContext value={value}>{children}</CurrencyContext>;
}

/** The currency amounts are shown in, and a formatter for NPR amounts. */
export function useCurrency() {
  const { shown: currency } = use(CurrencyContext);
  return { currency, money: (npr: number) => formatMoney(npr, currency) };
}

/** Shows every amount in the app in NPR or INR for now. Settings has the default. */
export function CurrencySwitch({ className }: { className?: string }) {
  const { shown, usual } = use(CurrencyContext);
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(shown);
  const hint = useRef<string | number>(undefined);

  function choose(next: Currency) {
    if (next === selected) return;
    startTransition(async () => {
      setSelected(next);
      const result = await attempt(() => setCurrency(next));
      if (result.error) return void toast.error(result.error);
      if (hint.current) toast.dismiss(hint.current);
      if (next === usual) return;
      // At the bottom, so it doesn't cover the switch on a phone.
      hint.current = toast(`Showing ${next} until you next unlock`, {
        position: "bottom-center",
        action: { label: "Make default", onClick: () => makeDefault(next) },
      });
    });
  }

  function makeDefault(currency: Currency) {
    startTransition(async () => {
      const result = await attempt(() => setDefaultCurrency(currency));
      if (result.error) toast.error(result.error);
      else toast.success(`Default currency is now ${currency}`);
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
