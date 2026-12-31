// In the order the dropdowns show them. Expenses store the name, so renaming or removing one
// needs a migration.
export const EXPENSE_TYPES = [
  "Food",
  "Groceries",
  "Travel",
  "Stay",
  "Shopping",
  "Electronics",
  "Fun",
  "Gifts",
  "Bills",
  "Rent",
  "Recharge",
  "EMI/Loan",
  "Health",
  "Grooming",
  "Education",
  "Misc",
] as const;

export type ExpenseType = (typeof EXPENSE_TYPES)[number];

// Every new account starts with this trip.
export const DEFAULT_TRIP = { slug: "ktm", name: "Kathmandu Trip" } as const;

export const TIME_ZONE = "Asia/Kathmandu";

export const CURRENCIES = ["NPR", "INR"] as const;

export type Currency = (typeof CURRENCIES)[number];

export const CURRENCY_NAMES: Record<Currency, string> = { NPR: "Nepalese rupee", INR: "Indian rupee" };

/** Holds only whether bank balances are hidden on this device. */
export const HIDE_BALANCES_COOKIE = "hide-balances";

// Nepal keeps the Nepali rupee fixed at 1.6 to the Indian rupee, so no live rate is needed.
export const NPR_PER: Record<Currency, number> = { NPR: 1, INR: 1.6 };
