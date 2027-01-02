import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { budgetMonth, openingMonth, shortBy, sumNPR, type Account, type BudgetEntry, type BudgetLine } from "@/lib/budget";
import { formatMoney } from "@/lib/format";
import map from "@/scripts/budget/map.example.json";
import { readBudget, readDay } from "@/scripts/budget/parse.mjs";
import { readWorkbook } from "@/scripts/budget/xlsx.mjs";

type Cell = string | number | { v: number; f?: boolean; done?: boolean; date?: boolean };

/** A small .xlsx, half of its files compressed. Styles: 0 plain, 1 done, 2 date. */
function xlsx(tabs: Record<string, Record<string, Cell>>): Buffer {
  const strings: string[] = [];
  const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const sheet = (cells: Record<string, Cell>) =>
    `<worksheet><sheetData><row r="1">${Object.entries(cells)
      .map(([ref, cell]) => {
        if (typeof cell === "string") return `<c r="${ref}" t="s"><v>${strings.push(cell) - 1}</v></c>`;
        const { v, f, done, date } = typeof cell === "number" ? { v: cell } : cell;
        return `<c r="${ref}" s="${done ? 1 : date ? 2 : 0}">${f ? "<f>A1*1</f>" : ""}<v>${v}</v></c>`;
      })
      .join("")}<c r="Z1" s="0"/></row></sheetData></worksheet>`;
  const sheets = Object.entries(tabs).map(([title, cells], i) => ({ title, id: i + 1, xml: sheet(cells) }));
  const files: [string, string][] = [
    ...sheets.map(({ id, xml }): [string, string] => [`xl/worksheets/sheet${id}.xml`, xml]),
    ["xl/workbook.xml", `<workbook><sheets>${sheets.map(({ title, id }) => `<sheet name="${escape(title)}" sheetId="${id}" r:id="r${id}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<Relationships>${sheets.map(({ id }) => `<Relationship Id="r${id}" Target="worksheets/sheet${id}.xml"/>`).join("")}</Relationships>`],
    ["xl/sharedStrings.xml", `<sst>${strings.map((text) => `<si><r><t>${escape(text.slice(0, 1))}</t></r><r><t xml:space="preserve">${escape(text.slice(1))}</t></r></si>`).join("")}</sst>`],
    [
      "xl/styles.xml",
      `<styleSheet><numFmts><numFmt numFmtId="170" formatCode="m/d/yyyy"/></numFmts><fills><fill><patternFill patternType="none"/></fill>
       <fill><patternFill patternType="solid"><fgColor rgb="FF00FF00"/><bgColor rgb="FF00FF00"/></patternFill></fill></fills>
       <cellXfs><xf numFmtId="0" fillId="0"/><xf numFmtId="4" fillId="1"/><xf numFmtId="170" fillId="0"/></cellXfs></styleSheet>`,
    ],
  ];
  const parts: Buffer[] = [];
  const index: Buffer[] = [];
  let at = 0;
  files.forEach(([name, text], i) => {
    const raw = Buffer.from(text);
    const data = i % 2 ? deflateRawSync(raw) : raw;
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(i % 2 ? 8 : 0, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(at, 42);
    parts.push(head, Buffer.from(name), data);
    index.push(entry, Buffer.from(name));
    at += 30 + name.length + data.length;
  });
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, ...index, end]);
}

const done = (v: number) => ({ v, done: true });
const MARCH: Record<string, Cell> = {
  A3: "Salary", B3: done(5000), A4: "Extras", A5: "Last month", B5: 100.5, B1: { v: 5100.5, f: true },
  D3: "Rent", E3: done(1000), D4: "Blue card", E4: { v: 300, f: true }, D5: "Blue card early", E5: done(200), D6: "Day to day", E6: { v: 712.5, f: true },
  D7: "Family savings", D8: "Next month", E8: 2888, E1: { v: 5100.5, f: true }, F1: 0, G1: 3800,
  A12: "Changed money", B12: 100, A13: "Lunch & tea", B13: 400, F13: 150, B14: 12.5, A15: "Market", B15: { v: 200, f: true }, C15: 320,
  H5: "Shoes", I5: 500, H6: "paid early", I6: -200, I1: 300, I2: 500, I3: 1000,
  L3: "before", M3: 900, L4: "Put in", M4: { v: 1000, f: true }, N4: { v: 1600, f: true }, K4: "04/03/2026",
  L5: "Taken out", M5: { v: -50, f: true }, N5: 80, K5: { v: 46300, date: true }, L6: "Lost day", M6: -10, K6: "04/05/2026", M1: 950,
  P3: "Emergency", Q3: 700, P4: "Funds", Q4: 1234.5678,
};

const read = (cells = MARCH, settings: object = map) => readBudget(readWorkbook(xlsx({ March: cells, Other: { A1: "not read" } })), settings);

describe("readWorkbook", () => {
  it("reads values, formulas, fills and dates", () => {
    const cells = readWorkbook(xlsx({ "A & B": { A1: "x < y & z", B1: done(2.5), C1: { v: 46300, date: true }, D1: { v: 3, f: true } } })).get("A & B")!;
    expect(cells.get("A1")).toMatchObject({ value: "x < y & z", formula: false, fill: null });
    expect(cells.get("B1")).toMatchObject({ value: 2.5, fill: "FF00FF00", date: null });
    expect(cells.get("C1")?.date).toBe("2026-10-05");
    expect(cells.get("D1")?.formula).toBe(true);
    expect(cells.get("Z1")?.value).toBeNull();
  });

  it("says so when the file is something else", () => {
    expect(() => readWorkbook(Buffer.from("name,amount"))).toThrow("not an .xlsx");
  });
});

describe("readDay", () => {
  const stored = (date: string) => ({ value: 1, date, formula: false, fill: null });
  it("puts back a day and month that were swapped", () => {
    expect(readDay(stored("2026-03-11"), "2026-11")).toBe("2026-11-03");
    expect(readDay(stored("2026-11-03"), "2026-11")).toBe("2026-11-03");
    expect(readDay(stored("2026-11-11"), "2026-11")).toBe("2026-11-11");
  });
  it("reads typed days, and gives up on those of another month", () => {
    const typed = (value: string) => ({ value, date: null, formula: false, fill: null });
    expect(readDay(typed("27/11/2026"), "2026-11")).toBe("2026-11-27");
    expect(readDay(typed("27/10/2026"), "2026-11")).toBeNull();
    expect(readDay(typed("31/11/2026"), "2026-11")).toBeNull();
    expect(readDay(typed("soon"), "2026-11")).toBeNull();
    expect(readDay(undefined, "2026-11")).toBeNull();
  });
});

describe("readBudget", () => {
  const budget = read();
  const entry = (name: string) => budget.entries.find((row) => row.name === name);

  it("reads income and the plan, with what is done", () => {
    expect(budget.lines.map(({ section, kind, name, amount, done }) => [section, kind, name, amount, done])).toEqual([
      ["income", "salary", "Salary", 5000, true],
      ["income", "carry", "Last month", 100.5, false],
      ["plan", "bill", "Rent", 1000, true],
      ["plan", "card", "Blue card", 300, false],
      ["plan", "early_payment", "Blue card early", 200, true],
      ["plan", "personal", "Day to day", 712.5, false],
      ["plan", "savings", "Family savings", 0, false],
      ["plan", "carry", "Next month", 2888, false],
    ]);
  });

  it("keeps the currency an amount was typed in", () => {
    expect(entry("Market")).toMatchObject({ amount: 320, currency: "NPR", inr: 200 });
    expect(entry("Lunch & tea")).toMatchObject({ amount: 400, currency: "INR", friendShare: 150, friends: "Asha" });
  });

  it("names rows without a name and marks those to check", () => {
    expect(entry("No name")).toMatchObject({ amount: 12.5, toCheck: true, note: "Which bank paid for this?", date: null });
  });

  it("tells card charges from early payments", () => {
    expect(budget.entries.filter(({ account }) => account === "card").map(({ kind, amount }) => [kind, amount])).toEqual([["charge", 500], ["early_payment", -200]]);
    expect(budget.accountMonths).toContainEqual({ account: "card", month: "2026-03", balance: null, cardLimit: 1000 });
  });

  it("reads savings with their days, leaving out the opening amount", () => {
    expect(budget.entries.filter(({ account }) => account === "family").map(({ name, amount, currency, date, toCheck }) => [name, amount, currency, date, toCheck])).toEqual([
      ["Put in", 1000, "INR", "2026-03-04", false],
      // 46300 is 5 October, so neither way round is in March.
      ["Taken out", -80, "NPR", null, true],
      ["Lost day", -10, "INR", null, true],
      ["Taken out", -800, "NPR", null, false],
    ]);
  });

  it("links exchanges to their rows, which are then not spending", () => {
    expect(budget.exchanges).toMatchObject([{ person: "Asha", sent: 1000, received: 1500, source: "2026-03!exchange-1" }]);
    expect(entry("Changed money")).toMatchObject({ exchange: "2026-03!exchange-1", spending: false });
  });

  it("keeps an exchange as spending when what came back was spent", () => {
    const { entries } = read(MARCH, { ...map, exchanges: map.exchanges.map((exchange) => ({ ...exchange, spent: true })) });
    expect(entries.find(({ name }) => name === "Changed money")).toMatchObject({ exchange: "2026-03!exchange-1", spending: true });
  });

  it("compares every total and explains a known difference", () => {
    const [month] = budget.months;
    expect(month!.checks.filter((check) => !check.same)).toEqual([
      { what: "savings: family", ours: 440, sheet: 950, same: false, why: "The sheet's total leaves out the last row." },
    ]);
    expect(month!.checks.map(({ what }) => what)).toEqual([
      "list: Day to day", "card: card bill", "card: card spent", "card: card plan line", "income", "plan", "left after the plan", "right now", "savings: family",
    ]);
    const wrong = read({ ...MARCH, B1: 5000 }).months[0]!.checks.find(({ what }) => what === "income");
    expect(wrong).toMatchObject({ ours: 5100.5, sheet: 5000, same: false, why: "" });
  });

  it("gives every row a source of its own, the same on every run", () => {
    const sources = [...budget.lines, ...budget.entries].map(({ source }) => source);
    expect(new Set(sources).size).toBe(sources.length);
    expect(read()).toEqual(budget);
  });

  it("stops on a map that doesn't fit the file", () => {
    expect(() => read(MARCH, { ...map, tabs: [{ ...map.tabs[0], title: "April" }] })).toThrow('no tab called "April"');
    expect(() => read(MARCH, { ...map, tabs: [map.tabs[0], map.tabs[0]] })).toThrow("Two tabs");
    expect(() => read(MARCH, { ...map, accounts: map.accounts.slice(0, 1) })).toThrow('no account "card"');
    expect(() => read({ ...MARCH, P5: "Gold", Q5: 5 })).toThrow('no account for the balance "Gold"');
  });
});

describe("budgetMonth", () => {
  const line = (id: number, section: "income" | "plan", kind: string, amount: number, done = true): BudgetLine => ({
    id, section, kind, name: kind, amount, currency: "INR", done, toCheck: false, note: "",
  });
  const entry = (id: number, extra: Partial<BudgetEntry>): BudgetEntry => ({
    id, kind: "item", name: "x", amount: 10, currency: "INR", date: null, accountId: null, lineId: null, exchangeId: null,
    spending: true, friendShare: null, friends: "", toCheck: false, note: "", ...extra,
  });
  const account = (id: number, kind: Account["kind"], extra: Partial<Account> = {}): Account => ({
    id, name: kind, kind, parentId: null, isMain: false, balance: null, cardLimit: null, saved: null, ...extra,
  });
  const month = budgetMonth({
    lines: [line(1, "income", "salary", 1000), line(2, "income", "refund", 50, false), line(3, "plan", "bill", 300), line(4, "plan", "card", 400, false), line(5, "plan", "personal", 60, false), line(6, "plan", "other", 20)],
    entries: [
      entry(1, { kind: "charge", accountId: 11, lineId: 4, amount: 500 }),
      entry(2, { kind: "early_payment", accountId: 11, lineId: 4, amount: -100 }),
      entry(3, { lineId: 5, amount: 40, friendShare: 15 }),
      entry(4, { lineId: 5, amount: 20, spending: false }),
      entry(5, { lineId: 6, amount: 20, toCheck: true }),
      entry(6, { kind: "move", accountId: 14, spending: false }),
    ],
    accounts: [
      account(10, "bank", { isMain: true }), account(11, "card", { cardLimit: 1000 }), account(12, "set_aside", { parentId: 10, balance: 200 }),
      account(13, "bank"), account(14, "savings", { saved: 160 }), account(15, "investment", { balance: 5 }), account(16, "savings"),
    ],
    exchanges: [],
  });

  it("works out what is left and what is in hand", () => {
    expect([month.moneyIn, month.planned, month.left, month.now].map((n) => n / 1.6)).toEqual([1050, 780, 270, 680]);
    expect([month.planDone, month.planCount]).toEqual([2, 4]);
  });
  it("takes early payments off a card's bill", () => {
    expect(month.cards).toMatchObject([{ bill: 640, paidEarly: 160, limit: 1600, overShare: 176 }]);
  });
  it("splits personal spending from other lists, and money that only moved", () => {
    expect(month.personal).toMatchObject({ total: 96, moved: 32, friends: 24 });
    expect(month.lists).toMatchObject([{ id: 6, total: 32 }]);
  });
  it("adds set-aside money to what is in hand for the main bank only", () => {
    expect(month.banks).toMatchObject([{ id: 10, aside: 320, holds: 320 + 680 * 1.6 }]);
  });
  it("leaves out savings that hadn't begun", () => {
    expect(month.savings).toMatchObject([{ id: 14, balance: 160, moves: [{ id: 6 }] }]);
  });
  it("collects what is to check", () => {
    expect(month.toCheck).toMatchObject([{ key: "row-5" }]);
  });

  it("adds amounts of both currencies without drifting", () => {
    expect(sumNPR(Array.from({ length: 30 }, () => ({ amount: 0.1, currency: "INR" as const })))).toBe(4.8);
    expect(sumNPR([{ amount: 3200, currency: "NPR" }, { amount: 2000.125, currency: "INR" }])).toBe(6400.2);
  });
});

describe("amounts with half a paisa", () => {
  it("round up when shown", () => {
    expect(formatMoney(sumNPR([{ amount: 100023.275, currency: "INR" }]), "INR")).toBe("₹1,00,023.28");
  });
});

describe("shortBy", () => {
  it("is what the rate promised less what came", () => {
    expect(shortBy({ sent: 1001, rate: 1.6, received: 1600 })).toBe(1.6);
    expect(shortBy({ sent: 1000, rate: 1.6, received: 1600 })).toBeNull();
    expect(shortBy({ sent: 1000, rate: 1.6, received: 1700 })).toBeNull();
    expect(shortBy({ sent: null, rate: null, received: 1700 })).toBeNull();
  });
});

describe("openingMonth", () => {
  it("is this month, or the closest one before it, or the first", () => {
    const months = ["2026-01", "2026-02", "2026-04"];
    expect(openingMonth(months, "2026-04-09")).toBe("2026-04");
    expect(openingMonth(months, "2026-03-09")).toBe("2026-02");
    expect(openingMonth(months, "2025-03-09")).toBe("2026-01");
    expect(openingMonth([], "2026-03-09")).toBeUndefined();
  });
});
