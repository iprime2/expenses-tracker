import { NPR_PER, type Currency } from "./constants";

// Works out a month of the budget from its rows. Rows keep the currency they were typed in; every figure
// here is in NPR like the rest of the app, but not rounded, so that INR amounts add up to the paisa.

export type Money = { amount: number; currency: Currency };

export type BudgetLine = Money & {
  id: number;
  section: "income" | "plan";
  kind: string;
  name: string;
  /** Received or paid. */
  done: boolean;
  toCheck: boolean;
  note: string;
};

export type BudgetEntry = Money & {
  id: number;
  kind: "item" | "charge" | "early_payment" | "move";
  name: string;
  /** Null when only the month is known. */
  date: string | null;
  accountId: number | null;
  lineId: number | null;
  exchangeId: number | null;
  /** False for money that only moved. */
  spending: boolean;
  friendShare: number | null;
  friends: string;
  toCheck: boolean;
  note: string;
};

export type Account = {
  id: number;
  name: string;
  kind: "bank" | "card" | "savings" | "investment" | "set_aside";
  parentId: number | null;
  isMain: boolean;
  /** What it stood at in the month, in INR, where that was written down. */
  balance: number | null;
  cardLimit: number | null;
  /** All that went into savings up to the end of the month, in NPR. Null before the first. */
  saved: number | null;
};

export type Exchange = {
  id: number;
  person: string;
  date: string | null;
  sent: number | null;
  sentCurrency: Currency;
  received: number;
  receivedCurrency: Currency;
  rate: number | null;
  wentTo: string;
  toCheck: boolean;
  note: string;
};

export type BudgetRows = { lines: BudgetLine[]; entries: BudgetEntry[]; accounts: Account[]; exchanges: Exchange[] };

/** A bill above this share of a card's limit is better paid early: a high share lowers a credit score. */
export const CARD_SHARE = 0.29;

// Rows have at most four decimals, so this only takes off what adding floats puts on.
const clean = (n: number) => Math.round(n * 1e5) / 1e5 || 0;

export const npr = ({ amount, currency }: Money) => clean(amount * NPR_PER[currency]);
export const sumNPR = (rows: Money[]) => clean(rows.reduce((total, row) => total + row.amount * NPR_PER[row.currency], 0));
const inr = (amount: number) => npr({ amount, currency: "INR" });

// What was earned, saved or moved is as private as a balance. What was spent is not.
const PRIVATE = ["carry", "savings", "investment", "move", "exchange"];

/** Whether hiding balances hides a row's amount too. */
export const isPrivate = (row: { kind: string; section?: string }) => row.section === "income" || PRIVATE.includes(row.kind);

/** How much less came than the rate promised, in the currency received. Null without a rate, or if nothing is missing. */
export function shortBy({ sent, rate, received }: Pick<Exchange, "sent" | "rate" | "received">): number | null {
  const short = sent === null || rate === null ? 0 : clean(sent * rate - received);
  return short > 0 ? short : null;
}

export function budgetMonth({ lines, entries, accounts, exchanges }: BudgetRows) {
  const income = lines.filter((line) => line.section === "income");
  const plan = lines.filter((line) => line.section === "plan");
  const done = ({ done }: BudgetLine) => done;
  const now = clean(sumNPR(income.filter(done)) - sumNPR(plan.filter(done)));

  const cards = accounts
    .filter(({ kind }) => kind === "card")
    .flatMap((account) => {
      const onCard = entries.filter((entry) => entry.accountId === account.id);
      // Usually one, but a month can pay two bills of the same card.
      return [...new Set(onCard.map(({ lineId }) => lineId))].map((lineId) => {
        const rows = onCard.filter((entry) => entry.lineId === lineId);
        const bill = sumNPR(rows);
        const limit = account.cardLimit === null ? null : inr(account.cardLimit);
        return {
          key: `${account.id}-${lineId}`,
          name: account.name,
          rows,
          bill,
          paidEarly: -sumNPR(rows.filter(({ kind }) => kind === "early_payment")) || 0,
          limit,
          overShare: limit === null ? 0 : Math.max(clean(bill - limit * CARD_SHARE), 0),
        };
      });
    });

  const items = entries.filter(({ kind }) => kind === "item");
  const list = (rows: BudgetEntry[]) => ({
    rows,
    total: sumNPR(rows),
    moved: sumNPR(rows.filter(({ spending }) => !spending)),
    friends: clean(rows.reduce((total, row) => total + (row.friendShare ?? 0) * NPR_PER[row.currency], 0)),
  });
  const isPersonal = new Set(plan.filter(({ kind }) => kind === "personal").map(({ id }) => id));
  const personal = list(items.filter(({ lineId }) => lineId === null || isPersonal.has(lineId)));
  const lists = plan
    .filter(({ id }) => !isPersonal.has(id))
    .map((line) => ({ id: line.id, name: line.name, kind: line.kind, ...list(items.filter(({ lineId }) => lineId === line.id)) }))
    .filter(({ rows }) => rows.length > 0);

  const held = (kind: Account["kind"]) =>
    accounts
      .filter((account) => account.kind === kind && account.balance !== null)
      .map((account) => ({ id: account.id, name: account.name, parentId: account.parentId, balance: inr(account.balance!) }));
  const setAside = held("set_aside");
  // The main bank also holds what is in hand. Without anything set aside there is nothing to add up.
  const banks =
    setAside.length === 0
      ? []
      : accounts
          .filter(({ kind }) => kind === "bank")
          .map(({ id, name, isMain }) => {
            const aside = clean(setAside.filter(({ parentId }) => parentId === id).reduce((total, { balance }) => total + balance, 0));
            return { id, name, aside, isMain, holds: clean(aside + (isMain ? now : 0)) };
          })
          .filter(({ isMain, aside }) => isMain || aside !== 0);
  const investments = held("investment");

  return {
    income,
    plan,
    moneyIn: sumNPR(income),
    planned: sumNPR(plan),
    left: clean(sumNPR(income) - sumNPR(plan)),
    /** Received minus paid so far. */
    now,
    planDone: plan.filter((line) => line.done && line.amount !== 0).length,
    /** A line without an amount has nothing to pay. */
    planCount: plan.filter(({ amount }) => amount !== 0).length,
    cards,
    personal,
    lists,
    banks,
    setAside,
    savings: accounts
      .filter((account) => account.kind === "savings" && account.saved !== null)
      .map(({ id, name, saved }) => ({
        id,
        name,
        balance: clean(saved!),
        moves: entries.filter((entry) => entry.kind === "move" && entry.accountId === id),
      })),
    investments,
    invested: clean(investments.reduce((total, { balance }) => total + balance, 0)),
    exchanges,
    toCheck: [
      ...[...lines, ...entries].map((row) => ({ ...row, key: `${"section" in row ? "line" : "row"}-${row.id}` })),
      ...exchanges.map((row) => ({
        ...row,
        key: `exchange-${row.id}`,
        kind: "exchange",
        name: row.wentTo || row.person,
        amount: row.received,
        currency: row.receivedCurrency,
      })),
    ].filter(({ toCheck }) => toCheck),
  };
}

export type BudgetMonth = ReturnType<typeof budgetMonth>;

/** The month to open with: this one, or else the latest before it, or else the first there is. */
export const openingMonth = (months: string[], today: string) =>
  months.findLast((month) => month <= today.slice(0, 7)) ?? months[0];
