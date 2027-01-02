"use client";

import { Eye, EyeOff } from "lucide-react";
import { createContext, use, useMemo, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { setBalancesHidden } from "@/app/actions";
import { useCurrency } from "@/components/currency";
import { Button } from "@/components/ui/button";
import { attempt } from "@/lib/attempt";
import type { Currency } from "@/lib/constants";
import { formatMoney, maskedMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const BalancesContext = createContext({ hidden: false, toggle: () => {} });

/** Whether what the banks hold is hidden, for a phone used in company. Spending is not. */
export const useBalances = () => use(BalancesContext);

/** `hidden` comes from the cookie, so the server already sends stars. */
export function BalancesProvider({ hidden: initial, children }: { hidden: boolean; children: ReactNode }) {
  const [hidden, setHidden] = useState(initial);
  const [, startTransition] = useTransition();
  const value = useMemo(() => {
    // Hides at once. The server only remembers it: an iPhone forgets a cookie set by a script after seven days.
    function toggle() {
      setHidden(!hidden);
      startTransition(async () => {
        const result = await attempt(() => setBalancesHidden(!hidden));
        if (result.error) toast.error(result.error);
      });
    }
    return { hidden, toggle };
  }, [hidden]);
  return <BalancesContext value={value}>{children}</BalancesContext>;
}

type BalanceProps = {
  npr: number;
  /** Off for an amount that isn't there to use now, like what a bank started with. */
  available?: boolean;
  /** Shows it in this currency whatever the switch says. */
  as?: Currency;
  className?: string;
};

/** An amount a bank holds: green, or red below zero. Hidden, it is always the same four stars without a colour. */
export function Balance({ npr, available = true, as, className }: BalanceProps) {
  const shown = useCurrency().currency;
  const currency = as ?? shown;
  const { hidden } = useBalances();
  if (!hidden) {
    const color = cn(className, npr < 0 && "text-destructive", available && npr > 0 && "text-available");
    return <span className={color}>{formatMoney(npr, currency)}</span>;
  }
  return (
    <span className={className}>
      <span aria-hidden>{maskedMoney(currency)}</span>
      <span className="sr-only">hidden</span>
    </span>
  );
}

/** What follows a balance: "overspent" below zero, unless that is hidden too. */
export function BalanceState({ npr }: { npr: number }) {
  const { hidden } = useBalances();
  return npr < 0 && !hidden ? "overspent" : "left";
}

export function BalancesToggle({ compact = false }: { compact?: boolean }) {
  const { hidden, toggle } = useBalances();
  const label = hidden ? "Show balances" : "Hide balances";
  const Icon = hidden ? EyeOff : Eye;
  return (
    <Button
      variant="ghost"
      size={compact ? "icon-lg" : "lg"}
      aria-label={compact ? label : undefined}
      className={compact ? "chrome size-11" : "w-full justify-start px-3 text-muted-foreground"}
      onClick={toggle}
    >
      <Icon className={compact ? "size-6" : "size-5"} strokeWidth={compact ? 1.75 : 2} />
      {!compact && label}
    </Button>
  );
}
