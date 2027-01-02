// Turns the month tabs of a budgeting spreadsheet into rows for the budget tables. A map file says which
// cells hold what, so nothing about the spreadsheet itself is written here. See map.example.json.

const RATE = 1.6; // NPR for 1 INR, as in lib/constants.ts.
const CARRY = "carry";

const round = (n) => Number(n.toFixed(4));
const sum = (rows) => round(rows.reduce((total, row) => total + row.inr, 0));
const same = (a, b) => Math.abs(a - b) < 0.005;
const inINR = (amount, currency) => round(currency === "NPR" ? amount / RATE : amount);
const inMonth = (date, month) => date?.slice(0, 7) === month;

/**
 * The day a cell means. A spreadsheet that reads dates as month/day stores 3 November, typed 03/11, as
 * 11 March. The month of the tab shows which was meant. Null when it fits neither way.
 */
export function readDay(cell, month) {
  if (!cell) return null;
  const typed = typeof cell.value === "string" && cell.value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const date = typed ? `${typed[3]}-${typed[2].padStart(2, "0")}-${typed[1].padStart(2, "0")}` : cell.date;
  if (!date) return null;
  const [year, m, day] = date.split("-");
  const real = (value) => !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  return [date, `${year}-${day}-${m}`].find((value) => inMonth(value, month) && real(value)) ?? null;
}

const findRule = (rules, name, month) =>
  (rules ?? []).find(
    (rule) => new RegExp(rule.match, "i").test(name) && (!rule.from || month >= rule.from) && (!rule.to || month <= rule.to),
  ) ?? {};

/** Everything in the mapped tabs, and how each month compares with the totals the spreadsheet shows. */
export function readBudget(sheets, map) {
  const accounts = map.accounts.map((account, position) => ({ parent: null, bank: null, main: false, ...account, position }));
  const keys = new Set(accounts.map(({ key }) => key));
  /** @type {{ accounts: any[], accountMonths: any[], lines: any[], entries: any[], exchanges: any[] }} */
  const out = { accounts, accountMonths: [], lines: [], entries: [], exchanges: [] };
  /** @type {{ month: string, checks: { what: string, ours: number, sheet: number, same: boolean, why: string }[], [key: string]: any }[]} */
  const months = [];

  for (const settings of map.tabs) {
    const tab = { ...map.layouts?.[settings.layout], ...settings };
    const { month } = tab;
    const cells = sheets.get(tab.title);
    if (!cells) throw new Error(`There is no tab called "${tab.title}".`);
    if (months.some((other) => other.month === month)) throw new Error(`Two tabs are mapped to ${month}.`);

    const number = (ref) => {
      const cell = cells.get(ref);
      return typeof cell?.value === "number" && !cell.date ? cell.value : null;
    };
    const text = (ref) => {
      const value = cells.get(ref)?.value;
      return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
    };
    const nameAt = (columns, row) => [columns].flat().map((column) => text(`${column}${row}`)).find(Boolean) ?? "";
    const source = (ref) => `${month}!${ref}`;
    const account = (key, where) => {
      if (key && !keys.has(key)) throw new Error(`${month} ${where}: there is no account "${key}" in the map.`);
      return key ?? null;
    };
    const own = (ref) => tab.cells?.[ref] ?? {};
    const isDone = (ref) => tab.done === "all" || cells.get(ref)?.fill === map.doneFill;

    // An amount worked out from an NPR one beside it was typed in NPR, so that is what is kept.
    function amountAt(ref, nprRef) {
      const value = number(ref);
      const npr = nprRef ? number(nprRef) : null;
      const typed =
        npr !== null && cells.get(ref).formula && !cells.get(nprRef).formula && Math.abs(Math.abs(value) * RATE - Math.abs(npr)) < 0.01;
      return typed
        ? { amount: round(Math.sign(value) * Math.abs(npr)), currency: "NPR", inr: round(value) }
        : { amount: round(value), currency: "INR", inr: round(value) };
    }
    const rows = ([first, last], column) =>
      Array.from({ length: last - first + 1 }, (_, i) => first + i).filter((row) => number(`${column}${row}`) !== null);

    // Income and the plan.
    const lines = [];
    for (const section of ["income", "plan"]) {
      const { name, amount, rows: range } = tab[section];
      for (let row = range[0]; row <= range[1]; row++) {
        const ref = `${amount}${row}`;
        const label = nameAt(name, row);
        const empty = number(ref) === null;
        // A plan line without an amount yet is still planned. An income row without one is a heading.
        if (own(ref).skip || (empty && (section === "income" || !label))) continue;
        const rule = { ...findRule(map.rules[section], label, month), ...own(ref) };
        lines.push({
          ...(empty ? { amount: 0, currency: "INR", inr: 0 } : amountAt(ref)),
          source: source(ref), month, section, ref,
          kind: rule.kind ?? "other",
          name: label || "No name",
          done: !empty && isDone(ref),
          account: account(rule.account, ref),
          position: row,
          toCheck: rule.toCheck ?? false,
          note: rule.note ?? "",
        });
      }
    }
    const lineFor = (test) => lines.find((line) => line.section === "plan" && test(line));

    // What plan lines are made of.
    const entries = [];
    const add = (ref, label, extra) => {
      const { toCheck = false, note = "", spending = true } = own(ref);
      entries.push({
        source: source(ref), month, ref, date: null, account: null, line: null, exchange: null,
        friendShare: null, friends: "", name: label || "No name", position: entries.length, toCheck, note, spending, ...extra,
      });
    };
    const checks = [];
    const check = (what, ours, sheet) => {
      if (sheet !== null && sheet !== undefined) checks.push({ what, ours, sheet, same: same(ours, sheet), why: tab.explain?.[what] ?? "" });
    };
    const checked = new Set();
    for (const list of tab.lists ?? []) {
      const line = lineFor(({ name }) => new RegExp(list.line, "i").test(name));
      if (!line) throw new Error(`${month}: no plan line matches "${list.line}".`);
      for (const row of rows(list.rows, list.amount)) {
        const ref = `${list.amount}${row}`;
        if (own(ref).skip) continue;
        const share = tab.shares?.[ref];
        add(ref, nameAt(list.name, row), {
          kind: "item",
          ...amountAt(ref, list.npr && `${list.npr}${row}`),
          line: line.source,
          ...(share && { friendShare: round(number(share[0])), friends: share[1] }),
        });
      }
      checked.add(line);
    }
    for (const line of checked) check(`list: ${line.name}`, sum(entries.filter((entry) => entry.line === line.source)), line.inr);

    // Cards. Paying one early shows as a negative row on it.
    for (const card of tab.cards ?? []) {
      const line = card.line
        ? lineFor(({ ref }) => ref === card.line)
        : lineFor(({ kind, account: key }) => kind === "card" && key === card.account);
      if (!line) throw new Error(`${month}: no plan line pays "${card.account}".`);
      const start = entries.length;
      for (const row of rows(card.rows, card.amount)) {
        const ref = `${card.amount}${row}`;
        const label = nameAt(card.name, row);
        if (own(ref).skip) continue;
        const early = new RegExp(map.earlyPayment, "i").test(label) && number(ref) < 0;
        add(ref, label, { kind: early ? "early_payment" : "charge", ...amountAt(ref), account: account(card.account, ref), line: line.source });
      }
      const added = entries.slice(start);
      const label = `card: ${card.account}${card.line ? ` (${card.line})` : ""}`;
      check(`${label} bill`, sum(added), card.bill ? number(card.bill) : null);
      check(`${label} spent`, sum(added.filter(({ kind }) => kind === "charge")), card.spent ? number(card.spent) : null);
      check(`${label} plan line`, sum(added), line.inr);
      const limit = card.limit ? number(card.limit) : null;
      if (limit) setMonth(card.account, { cardLimit: round(limit) });
    }

    // Savings with a dated list of what went in and out.
    for (const list of tab.savings ?? []) {
      for (const row of rows(list.rows, list.amount)) {
        const ref = `${list.amount}${row}`;
        const label = nameAt(list.name, row);
        if (own(ref).skip || new RegExp(map.openingRow, "i").test(label) || number(ref) === 0) continue;
        const day = list.date ? cells.get(`${list.date}${row}`) : null;
        const date = readDay(day, month);
        const wrongDay = Boolean(day && day.value !== null && !date);
        add(ref, label, {
          kind: "move", ...amountAt(ref, list.npr && `${list.npr}${row}`), account: account(list.account, ref), date, spending: false,
          ...(wrongDay && { toCheck: true, note: "Its date is not in this month." }),
        });
      }
    }
    (map.moves ?? []).filter((move) => move.month === month).forEach(({ account: key, name, amount, currency, date = null, note = "", toCheck = false }, i) =>
      add(`move-${i + 1}`, name, { kind: "move", amount, currency, inr: inINR(amount, currency), account: account(key, name), date, note, toCheck, spending: false }),
    );

    // What investments and set-aside money stood at.
    function setMonth(key, values) {
      const found = out.accountMonths.find((row) => row.account === key && row.month === month);
      if (found) Object.assign(found, values);
      else out.accountMonths.push({ account: account(key, "balance"), month, balance: null, cardLimit: null, ...values });
    }
    if (tab.balances) {
      for (const row of rows(tab.balances.rows, tab.balances.amount)) {
        const ref = `${tab.balances.amount}${row}`;
        const label = nameAt(tab.balances.name, row);
        const key = own(ref).account ?? findRule(map.rules.balances, label, month).account;
        if (!key) throw new Error(`${month} ${ref}: no account for the balance "${label}".`);
        setMonth(key, { balance: round(number(ref)) });
      }
    }

    // Money changed through a person.
    (map.exchanges ?? []).filter((exchange) => exchange.month === month).forEach((exchange, i) => {
      const key = `${month}!exchange-${i + 1}`;
      out.exchanges.push({
        date: null, person: "", sent: null, sentCurrency: "INR", receivedCurrency: "NPR", rate: null, wentTo: "", note: "", toCheck: false,
        ...exchange, source: key,
      });
      for (const ref of exchange.entries ?? []) {
        const entry = entries.find((other) => other.ref === ref);
        if (!entry) throw new Error(`${month}: there is no row ${ref} for an exchange.`);
        // Spending, if what came back was spent and nothing else shows on what.
        Object.assign(entry, { exchange: key, spending: exchange.spent ?? false });
      }
    });

    const of = (section, test = () => true) => sum(lines.filter((line) => line.section === section && test(line)));
    const totals = { income: of("income"), plan: of("plan") };
    const at = (name) => (tab.totals?.[name] ? number(tab.totals[name]) : null);
    check("income", totals.income, at("income"));
    check("plan", totals.plan, at("plan"));
    check("left after the plan", round(totals.income - totals.plan), at("left"));
    const done = ({ done }) => done;
    check("right now", round(of("income", done) - of("plan", done)), at("now"));

    out.lines.push(...lines);
    out.entries.push(...entries);
    months.push({
      month, checks, ...totals,
      left: round(totals.income - totals.plan),
      carriedIn: of("income", ({ kind }) => kind === CARRY),
      carriedOut: of("plan", ({ kind }) => kind === CARRY),
      savings: (tab.savings ?? []).map((list) => ({ ...list, sheet: list.total ? number(list.total) : null, why: tab.explain?.[`savings: ${list.account}`] ?? "" })),
      counts: { income: lines.filter((l) => l.section === "income").length, plan: lines.filter((l) => l.section === "plan").length, entries: entries.length },
    });
  }

  months.sort((a, b) => a.month.localeCompare(b.month));
  months.forEach((item, i) => {
    // Savings build up over the months, so they can only be compared once all are read.
    for (const { account, sheet, why } of item.savings) {
      if (sheet === null) continue;
      const ours = sum(out.entries.filter((entry) => entry.kind === "move" && entry.account === account && entry.month <= item.month));
      item.checks.push({ what: `savings: ${account}`, ours, sheet, same: same(ours, sheet), why });
    }
    const before = months[i - 1];
    if (before && (before.carriedOut || item.carriedIn)) {
      const ours = before.carriedOut || before.left;
      const why = map.tabs.find((tab) => tab.month === item.month).explain?.["carried in"] ?? "";
      item.checks.push({ what: "carried in", ours, sheet: item.carriedIn, same: same(ours, item.carriedIn), why });
    }
    delete item.savings;
  });
  const toCheck = [...out.lines, ...out.entries, ...out.exchanges].filter((row) => row.toCheck);
  return { ...out, months, toCheck };
}
