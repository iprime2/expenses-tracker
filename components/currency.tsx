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

// Drawn 36 px high in a 44 px target. The two options of an amount field look the same.
export const switchBox =
  "chrome relative flex h-11 w-[90px] shrink-0 before:absolute before:inset-x-0 before:inset-y-1 before:rounded-lg before:border before:border-border";
export const switchOption =
  "group/option relative flex h-11 flex-1 cursor-pointer items-center outline-none first:pl-[3px] last:pr-[3px]";
export const switchFace = cn(
  "grid h-[30px] w-full place-items-center rounded-md text-sm font-medium text-muted-foreground transition-colors duration-[80ms]",
  "group-hover/option:text-foreground group-active/option:bg-accent group-has-focus-visible/option:ring-[3px] group-has-focus-visible/option:ring-ring/50 group-focus-visible/option:ring-[3px] group-focus-visible/option:ring-ring/50",
  "group-has-checked/option:bg-secondary group-has-checked/option:font-semibold group-has-checked/option:text-foreground",
  "group-aria-pressed/option:bg-secondary group-aria-pressed/option:font-semibold group-aria-pressed/option:text-foreground",
);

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
        actionButtonStyle: { height: "2.75rem", marginBlock: "-0.5rem", paddingInline: "0.875rem" },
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
      className={cn(switchBox, className)}
    >
      {CURRENCIES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === selected}
          onClick={() => choose(option)}
          className={switchOption}
        >
          <span className={switchFace}>{option}</span>
        </button>
      ))}
    </div>
  );
}
