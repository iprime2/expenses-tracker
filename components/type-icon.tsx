import {
  BedDouble,
  Bus,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  House,
  Laptop,
  ReceiptText,
  Scissors,
  Shapes,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Ticket,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import type { ExpenseType } from "@/lib/constants";

const ICONS: Record<ExpenseType, LucideIcon> = {
  Food: UtensilsCrossed,
  Groceries: ShoppingBasket,
  Travel: Bus,
  Stay: BedDouble,
  Shopping: ShoppingBag,
  Electronics: Laptop,
  Fun: Ticket,
  Gifts: Gift,
  Bills: ReceiptText,
  Rent: House,
  Recharge: Smartphone,
  "EMI/Loan": HandCoins,
  Health: HeartPulse,
  Grooming: Scissors,
  Education: GraduationCap,
  Misc: Shapes,
};

export function TypeIcon({ type, className }: { type: string; className?: string }) {
  const Icon = ICONS[type as ExpenseType] ?? Shapes;
  return <Icon aria-hidden className={className} />;
}
