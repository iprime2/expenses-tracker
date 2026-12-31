import { Banknote, Landmark } from "lucide-react";
import type { CSSProperties } from "react";
import { TypeIcon } from "@/components/type-icon";
import { bankColor, typeColor } from "@/lib/tones";
import { cn } from "@/lib/utils";

const badge = "inline-flex h-6 min-w-0 items-center gap-1 px-2 text-sm font-medium text-(--tone)";
const tone = (color: string) => ({ "--tone": color }) as CSSProperties;

/** Filled, so it can't be taken for a bank. */
export function TypeBadge({ type, className }: { type: string; className?: string }) {
  return (
    <span className={cn(badge, "shrink-0 rounded-sm bg-(--tone)/15", className)} style={tone(typeColor(type))}>
      <TypeIcon type={type} className="size-3.5 shrink-0" />
      {type}
    </span>
  );
}

export function BankIcon({ name, className }: { name: string; className?: string }) {
  const Icon = /\bcash\b/i.test(name) ? Banknote : Landmark;
  return <Icon className={className} aria-hidden />;
}

/** Outlined and round, so it can't be taken for a type. */
export function BankBadge({ name, color, className }: { name: string; color: number; className?: string }) {
  return (
    <span className={cn(badge, "rounded-full border border-(--tone)/45", className)} style={tone(bankColor(color))}>
      <BankIcon name={name} className="size-3.5 shrink-0" />
      <span className="truncate">{name}</span>
    </span>
  );
}
