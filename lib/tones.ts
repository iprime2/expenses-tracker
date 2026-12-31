import type { ExpenseType } from "./constants";

/** A `--tone-*` colour in globals.css. */
type Tone = "orange" | "yellow" | "green" | "teal" | "blue" | "violet" | "magenta" | "grey";

// Sixteen colours can't be told apart, so related types share one. The icon and name tell them apart.
const TYPE_TONES: Record<ExpenseType, Tone> = {
  Food: "orange",
  Groceries: "orange",
  Travel: "blue",
  Stay: "blue",
  Shopping: "magenta",
  Electronics: "magenta",
  Fun: "violet",
  Gifts: "violet",
  Bills: "yellow",
  Rent: "yellow",
  Recharge: "yellow",
  "EMI/Loan": "yellow",
  Health: "teal",
  Grooming: "teal",
  Education: "green",
  Misc: "grey",
};

/** In an order that keeps neighbours apart for colour-blind people too. Banks store a position in it. */
export const BANK_TONES: Tone[] = ["blue", "orange", "magenta", "yellow", "teal", "violet", "green"];

const cssColor = (tone: Tone) => `var(--tone-${tone})`;

export const typeColor = (type: string) => cssColor(TYPE_TONES[type as ExpenseType] ?? "grey");
export const bankColor = (color: number) => cssColor(BANK_TONES[color % BANK_TONES.length]!);
