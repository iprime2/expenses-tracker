import { describe, expect, it } from "vitest";
import { dateLabel, dayOfMonthIn, monthRange, shiftMonth, spendingBars } from "@/lib/dates";
import { formatMoney, fromNPR, todayInNepal, toNPR } from "@/lib/format";
import { slugify } from "@/lib/slug";
import {
  bankSchema,
  depositSchema,
  expenseSchema,
  parseFilters,
  parseLimit,
  pinSchema,
  tripLinkSchema,
} from "@/lib/validation";

describe("format", () => {
  it("formats rupees with lakh grouping", () => {
    expect(formatMoney(150000, "NPR")).toBe("Rs 1,50,000");
    expect(formatMoney(99.5, "NPR")).toBe("Rs 99.50");
    expect(formatMoney(-1200, "NPR")).toBe("-Rs 1,200");
  });

  it("shows NPR amounts in INR at the fixed rate", () => {
    expect(formatMoney(160, "INR")).toBe("₹100");
    expect(formatMoney(-350.25, "INR")).toBe("-₹218.91");
    expect(formatMoney(6000.17, "NPR", { whole: true })).toBe("Rs 6,000");
  });

  it("gives back exactly what was typed in INR", () => {
    for (let paisa = 1; paisa <= 100_000; paisa++) {
      const typed = paisa / 100;
      if (fromNPR(toNPR(typed, "INR"), "INR") !== typed) expect.fail(`${typed} changed`);
    }
  });

  it("uses Nepal's date, not UTC", () => {
    expect(todayInNepal(new Date("2026-12-29T18:14:00Z"))).toBe("2026-12-29");
    expect(todayInNepal(new Date("2026-12-29T18:15:00Z"))).toBe("2026-12-30");
  });
});

describe("dates", () => {
  it("does not shift calendar dates", () => {
    expect(dateLabel("2026-12-29")).toBe("29 Dec 2026");
  });

  it("moves between months across years", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(monthRange("2028-02")).toEqual({ from: "2028-02-01", to: "2028-03-01" });
  });

  it("clamps to the end of a shorter month", () => {
    expect(dayOfMonthIn("2026-02", 31)).toBe("2026-02-28");
    expect(dayOfMonthIn("2026-02", 5)).toBe("2026-02-05");
  });

  it("makes one bar per day and fills the gaps", () => {
    const bars = spendingBars([{ date: "2026-12-02", total: 50 }], "2026-12-01", "2026-12-04");
    expect(bars.map((b) => b.total)).toEqual([0, 50, 0]);
    expect(bars[1]).toMatchObject({ key: "2026-12-02", tick: "2" });
  });

  it("switches to months for long ranges without losing any spending", () => {
    const totals = [
      { date: "2026-11-30", total: 1 },
      { date: "2026-12-01", total: 2 },
      { date: "2027-02-10", total: 4 },
    ];
    const bars = spendingBars(totals, "2026-11-30", "2027-02-11");
    expect(bars.map((b) => [b.key, b.total])).toEqual([
      ["2026-11", 1],
      ["2026-12", 2],
      ["2027-01", 0],
      ["2027-02", 4],
    ]);
  });
});

describe("slugify", () => {
  it.each([
    ["Pokhara, with family!", "pokhara-with-family"],
    ["Café  Crawl", "cafe-crawl"],
    ["काठमाडौं", "trip"],
  ])("%s -> %s", (name, slug) => expect(slugify(name)).toBe(slug));
});

describe("validation", () => {
  const expense = { currency: "NPR", name: " Momo ", amount: "250.50", bankId: "2", type: "Food", date: "2026-12-29" };

  it("accepts a valid expense and keeps the exact amount", () => {
    expect(expenseSchema.parse(expense)).toEqual({ ...expense, bankId: 2, name: "Momo" });
  });

  it.each([
    ["amount", "0"],
    ["amount", "-5"],
    ["amount", "1.234"],
    ["amount", "1e5"],
    ["amount", "10000000000"],
    ["type", "Lottery"],
    ["date", "2026-02-30"],
    ["date", "0206-12-29"],
    ["name", "  "],
    ["bankId", ""],
  ])("rejects an expense with %s = %j", (field, value) => {
    expect(expenseSchema.safeParse({ ...expense, [field]: value }).success).toBe(false);
  });

  it("allows a bank with zero balance", () => {
    expect(bankSchema.safeParse({ name: "eSewa", initialBalance: "0", currency: "NPR" }).success).toBe(true);
    expect(bankSchema.safeParse({ name: "eSewa", initialBalance: "0", currency: "USD" }).success).toBe(false);
    expect(bankSchema.safeParse({ name: "eSewa", initialBalance: "9999999999", currency: "INR" }).success).toBe(false);
  });

  it("still accepts every type that saved expenses use", () => {
    const expense = { bankId: "1", name: "x", amount: "1", currency: "NPR", date: "2026-12-30" };
    for (const type of ["Food", "Travel", "Shopping", "Bills", "Recharge", "Health", "EMI/Loan", "Misc", "Electronics"]) {
      expect(expenseSchema.safeParse({ ...expense, type }).success).toBe(true);
    }
  });

  it("checks money added to a bank", () => {
    const deposit = { amount: "500", currency: "INR", note: " Salary ", date: "2026-12-30" };
    expect(depositSchema.parse(deposit)).toEqual({ ...deposit, note: "Salary" });
    expect(depositSchema.safeParse({ ...deposit, note: "" }).success).toBe(true);
    expect(depositSchema.safeParse({ ...deposit, amount: "0" }).success).toBe(false);
    expect(depositSchema.safeParse({ ...deposit, amount: "-5" }).success).toBe(false);
    expect(depositSchema.safeParse({ ...deposit, amount: "9999999999" }).success).toBe(false);
  });

  it("checks how a trip is linked", () => {
    expect(tripLinkSchema.parse({ type: "Travel", date: "2026-12-29" })).toEqual({ type: "Travel", date: "2026-12-29" });
    expect(tripLinkSchema.safeParse({ type: "Nope", date: "2026-12-29" }).success).toBe(false);
    expect(tripLinkSchema.safeParse({ type: "Travel", date: "" }).success).toBe(false);
  });

  it("requires exactly four digits for a PIN", () => {
    expect(pinSchema.safeParse("0123").success).toBe(true);
    for (const bad of ["123", "12345", "12a4", ""]) expect(pinSchema.safeParse(bad).success).toBe(false);
  });

  it("ignores invalid filters", () => {
    expect(parseFilters({ bank: "3", type: "EMI/Loan", month: "2026-12", q: " momo " })).toEqual({
      bankId: 3,
      type: "EMI/Loan",
      month: "2026-12",
      query: "momo",
    });
    const none = { bankId: null, type: null, month: null, query: null };
    expect(parseFilters({ bank: "x", type: ["Nope"], month: "2026-13", q: "  " })).toEqual(none);
  });

  it("bounds the number of rows", () => {
    expect([undefined, "abc", "10", "100", "999999"].map(parseLimit)).toEqual([50, 50, 50, 100, 5000]);
  });
});
