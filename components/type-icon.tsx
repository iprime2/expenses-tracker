import {
  Bus,
  HandCoins,
  HeartPulse,
  ReceiptText,
  Shapes,
  ShoppingBag,
  Smartphone,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import type { ExpenseType } from "@/lib/constants";

const ICONS: Record<ExpenseType, LucideIcon> = {
  Food: UtensilsCrossed,
  Travel: Bus,
  Shopping: ShoppingBag,
  Bills: ReceiptText,
  Recharge: Smartphone,
  Health: HeartPulse,
  "EMI/Loan": HandCoins,
  Misc: Shapes,
};

export function TypeIcon({ type, className }: { type: string; className?: string }) {
  const Icon = ICONS[type as ExpenseType] ?? Shapes;
  return <Icon aria-hidden className={className} />;
}
