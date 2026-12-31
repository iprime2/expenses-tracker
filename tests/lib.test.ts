import { describe, expect, it } from "vitest";
import {
  calendarDays,
  dateLabel,
  dayOfMonthIn,
  monthBars,
  monthRange,
  shiftMonth,
  weekday,
  wholeWeeks,
} from "@/lib/dates";
import { formatMoney, formatShort, fromNPR, maskedMoney, shorten, todayInNepal, toNPR } from "@/lib/format";
import { limitStatus } from "@/lib/limit";
import { slugify } from "@/lib/slug";
import {
  bankSchema,
  depositSchema,
  expenseSchema,
  limitSchema,
  parseDay,
  parseFilters,
  parseLimit,
  pinSchema,
  transferSchema,
  tripLinkSchema,
} from "@/lib/validation";

describe("format", () => {
  it("formats rupees with lakh grouping", () => {
    expect(formatMoney(150000, "NPR")).toBe("Rs 1,50,000");
    expect(formatMoney(99.5, "NPR")).toBe("Rs 99.50");
    expect(formatMoney(-1200, "NPR")).toBe("-Rs 1,200");
  });

  it("cuts only long names", () => {
    expect(shorten("Second-hand Royal Enfield from Balkhu")).toBe("Second-hand Royal Enfield fr…");
    expect(shorten("x".repeat(28))).toBe("x".repeat(28));
  });

  it("masks every amount the same way", () => {
    expect(maskedMoney("NPR")).toBe("Rs ****");
    expect(maskedMoney("INR")).toBe("₹****");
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

  it("shortens amounts to fit a calendar day", () => {
    const short = (npr: number) => formatShort(npr, "NPR");
    expect([950.4, 9999, 9999.6, 18000.5, 99949, 99950, 125000, 9994999, 9995000].map(short)).toEqual(
      ["950", "9,999", "10k", "18k", "99.9k", "1L", "1.3L", "99.9L", "1Cr"],
    );
    expect(formatShort(16000, "INR")).toBe("10k");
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

  it("ranks the days of a calendar by what was spent", () => {
    const totals = [
      { date: "2026-12-01", total: 100 },
      { date: "2026-12-02", total: 200 },
      { date: "2026-12-03", total: 200 },
      { date: "2026-12-05", total: 90000 },
      { date: "2027-01-01", total: 999999 },
    ];
    const days = calendarDays(totals, "2026-12-01", "2026-12-06");
    expect(days.map((d) => d.level)).toEqual([1, 3, 3, 0, 4]);
    expect(calendarDays([], "2026-12-01", "2027-01-01").every((d) => d.level === 0)).toBe(true);
    expect(calendarDays([{ date: "2026-12-01", total: 5 }], "2026-12-01", "2026-12-02")[0]!.level).toBe(4);
  });

  it("covers whole weeks from Sunday to Saturday", () => {
    expect(wholeWeeks("2026-12-29", "2026-12-30")).toEqual({ from: "2026-12-27", to: "2027-01-03" });
    expect(wholeWeeks("2026-12-27", "2027-01-02")).toEqual({ from: "2026-12-27", to: "2027-01-03" });
    expect(weekday("2026-12-27")).toBe(0);
  });

  it("adds a long trip up by month, with gaps as zero", () => {
    const totals = [
      { date: "2026-11-30", total: 1 },
      { date: "2026-12-01", total: 2 },
      { date: "2027-02-10", total: 4 },
    ];
    expect(monthBars(totals, "2026-11-30", "2027-02-10").map((b) => [b.key, b.total])).toEqual([
      ["2026-11", 1],
      ["2026-12", 2],
      ["2027-01", 0],
      ["2027-02", 4],
    ]);
  });
});

describe("limitStatus", () => {
  it("splits what is left over the days left, today included", () => {
    expect(limitStatus(31000, 10000, "2026-12", "2026-12-18")).toEqual({
      left: 21000,
      percentUsed: 32,
      perDay: 1500,
      elapsed: 18 / 31,
    });
    expect(limitStatus(1, 0.29, "2026-12", "2026-12-18").percentUsed).toBe(29);
    expect(limitStatus(3000, 0, "2027-02", "2027-02-01").perDay).toBeCloseTo(3000 / 28);
  });

  it("has no daily amount on the last day, when used up or in other months", () => {
    expect(limitStatus(100, 40, "2026-12", "2026-12-31")).toMatchObject({ left: 60, perDay: null, elapsed: 1 });
    expect(limitStatus(100, 100, "2026-12", "2026-12-05")).toMatchObject({ left: 0, percentUsed: 100, perDay: null });
    expect(limitStatus(100, 100.1, "2026-12", "2026-12-05")).toMatchObject({ left: -0.1, perDay: null });
    expect(limitStatus(100, 99.99, "2026-11", "2026-12-05")).toEqual({
      left: 0.01,
      percentUsed: 99,
      perDay: null,
      elapsed: null,
    });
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

  it("ignores a day that isn't a date", () => {
    expect(parseDay("2026-12-29")).toBe("2026-12-29");
    expect([parseDay("2026-02-30"), parseDay("x"), parseDay(undefined)]).toEqual([null, null, null]);
  });

  it("checks a move between banks", () => {
    const move = { amount: "5000", currency: "NPR", fromBankId: "3", toBankId: "4", date: "2026-12-31" };
    expect(transferSchema.safeParse(move).data).toMatchObject({ fromBankId: 3, toBankId: 4, amount: "5000" });
    const message = (change: object) => transferSchema.safeParse({ ...move, ...change }).error?.issues[0]?.message;
    expect(message({ toBankId: "3" })).toBe("Choose two different banks");
    expect(message({ toBankId: "" })).toBe("Choose where the money goes");
    expect(message({ amount: "0" })).toBe("Amount must be more than 0");
    expect(message({ amount: "9999999999", currency: "INR" })).toBe("Amount is too large");
  });

  it("checks a monthly limit", () => {
    const ok = (amount: string, currency = "NPR") => limitSchema.safeParse({ amount, currency }).success;
    expect([ok("50000"), ok("0.01", "INR"), ok("9999999999.99")]).toEqual([true, true, true]);
    expect([ok("0"), ok("-5"), ok(""), ok("1.234"), ok("9999999999", "INR"), ok("5", "USD")]).toEqual(Array(6).fill(false));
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
