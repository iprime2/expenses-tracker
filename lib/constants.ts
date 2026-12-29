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

// The section every account starts with. More trips are just more rows in `trips`.
export const DEFAULT_TRIP = { slug: "ktm", name: "Kathmandu Trip" } as const;

export const TIME_ZONE = "Asia/Kathmandu";
