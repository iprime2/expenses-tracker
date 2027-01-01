"use client";

import { useCurrency } from "@/components/currency";
import { cn } from "@/lib/utils";

/** An amount that was spent, in red. Nothing spent has no colour. */
export function Spent({ npr, className }: { npr: number; className?: string }) {
  const { money } = useCurrency();
  return <span className={cn(className, npr > 0 && "text-spent")}>{money(npr)}</span>;
}
