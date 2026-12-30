export const EXPENSE_TYPES = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Recharge",
  "Health",
  "EMI/Loan",
  "Misc",
] as const;

export type ExpenseType = (typeof EXPENSE_TYPES)[number];

// Every new account starts with this trip.
export const DEFAULT_TRIP = { slug: "ktm", name: "Kathmandu Trip" } as const;

export const TIME_ZONE = "Asia/Kathmandu";

export const CURRENCIES = ["NPR", "INR"] as const;

export type Currency = (typeof CURRENCIES)[number];

// Nepal keeps the Nepali rupee fixed at 1.6 to the Indian rupee, so no live rate is needed.
export const NPR_PER: Record<Currency, number> = { NPR: 1, INR: 1.6 };
