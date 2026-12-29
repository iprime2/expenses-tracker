import { describe, expect, it } from "vitest";
import { formatDate, formatNPR, todayInNepal } from "@/lib/format";
import { bankSchema, expenseSchema, parseFilters, pinSchema } from "@/lib/validation";

describe("format", () => {
  it("formats rupees with lakh grouping", () => {
    expect(formatNPR(150000)).toBe("Rs 1,50,000");
    expect(formatNPR(99.5)).toBe("Rs 99.50");
    expect(formatNPR(-1200)).toBe("-Rs 1,200");
  });

  it("uses Nepal's date, not UTC", () => {
    expect(todayInNepal(new Date("2026-12-29T18:14:00Z"))).toBe("2026-12-29");
    expect(todayInNepal(new Date("2026-12-29T18:15:00Z"))).toBe("2026-12-30");
  });

  it("does not shift calendar dates", () => {
    expect(formatDate("2026-12-29")).toBe("29 Dec 2026");
  });
});

describe("validation", () => {
  const expense = { tripId: "1", name: " Momo ", amount: "250.50", bankId: "2", type: "Food", date: "2026-12-29" };

  it("accepts a valid expense and keeps the exact amount", () => {
    expect(expenseSchema.parse(expense)).toEqual({ ...expense, tripId: 1, bankId: 2, name: "Momo" });
  });

  it.each([
    ["amount", "0"],
    ["amount", "-5"],
    ["amount", "1.234"],
    ["amount", "1e5"],
    ["amount", "10000000000"],
    ["type", "Rent"],
    ["date", "2026-02-30"],
    ["name", "  "],
    ["bankId", ""],
  ])("rejects an expense with %s = %j", (field, value) => {
    expect(expenseSchema.safeParse({ ...expense, [field]: value }).success).toBe(false);
  });

  it("allows a bank with zero balance", () => {
    expect(bankSchema.safeParse({ name: "eSewa", initialBalance: "0" }).success).toBe(true);
  });

  it("requires exactly four digits for a PIN", () => {
    expect(pinSchema.safeParse("0123").success).toBe(true);
    for (const bad of ["123", "12345", "12a4", ""]) expect(pinSchema.safeParse(bad).success).toBe(false);
  });

  it("ignores invalid filters", () => {
    expect(parseFilters({ bank: "3", type: "EMI/Loan" })).toEqual({ bankId: 3, type: "EMI/Loan" });
    expect(parseFilters({ bank: "x", type: ["Nope"] })).toEqual({ bankId: null, type: null });
  });
});
