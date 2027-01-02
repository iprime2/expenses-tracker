import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { neon } from "@neondatabase/serverless";
import { readBudget } from "./budget/parse.mjs";
import { readWorkbook } from "./budget/xlsx.mjs";

const USAGE = `Brings a budgeting spreadsheet into the budget tables.

  node scripts/import-budget.mjs <file.xlsx> <map.json>                        compare only, needs no database
  node scripts/import-budget.mjs <file.xlsx> <map.json> --user <login> --write  replace this import with the file
  node scripts/import-budget.mjs --remove <source> --user <login> --write       take the whole import out again

The map says which cells hold what: see scripts/budget/map.example.json. Keep a real one out of the repository.
--write needs DATABASE_URL.`;

const TIMEOUT = 60_000;
const money = (n) => n.toLocaleString("en-IN", { maximumFractionDigits: 4 });

function connect() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  console.log(`Database: ${new URL(process.env.DATABASE_URL).host}`);
  return neon(process.env.DATABASE_URL, { fetchOptions: { signal: AbortSignal.timeout(TIMEOUT) } });
}

async function findUser(sql, login) {
  const [user] = await sql.query("SELECT id FROM users WHERE github_login = $1", [login]);
  if (!user) throw new Error(`Nobody called "${login}" has signed in to this database.`);
  return user.id;
}

/** What each month came to and every total that differs from the spreadsheet. */
function report({ months, toCheck }) {
  const differences = [];
  for (const { month, income, plan, left, carriedIn, carriedOut, counts, checks } of months) {
    const wrong = checks.filter((check) => !check.same);
    console.log(
      `${month}  in ${money(income)} (${money(carriedIn)} carried in)  plan ${money(plan)} (${money(carriedOut)} carried on)  left ${money(left)}` +
        `  rows ${counts.income}+${counts.plan}+${counts.entries}  ${checks.length - wrong.length} of ${checks.length} totals match`,
    );
    for (const { what, ours, sheet, why } of wrong) {
      differences.push({ month, why });
      console.log(`    ${what}: rows add up to ${money(ours)}, the sheet says ${money(sheet)} (${money(ours - sheet)}). ${why || "NOT EXPLAINED"}`);
    }
  }
  const open = differences.filter(({ why }) => !why).length;
  console.log(`\n${months.length} months. Differences: ${differences.length}, not explained: ${open}.`);
  if (toCheck.length > 0) console.log(`\nTo check (${toCheck.length}):`);
  for (const { source, name, wentTo, amount, received, note } of toCheck) {
    console.log(`    ${source}  ${name ?? wentTo}  ${money(amount ?? received)}  ${note}`);
  }
}

// One transaction, so a run that fails leaves the last import as it was.
async function write(sql, userId, { source, hash, budget }) {
  const insert = (table, columns, select, rows) =>
    sql.query(
      `INSERT INTO ${table} (${columns}) SELECT ${select.columns} FROM jsonb_to_recordset($3::jsonb) AS r(${select.types})
       JOIN budget_imports i ON i.user_id = $1 AND i.source = $2 ${select.joins ?? ""}`,
      [userId, source, JSON.stringify(rows)],
    );
  const joined = (table, key, alias) => `LEFT JOIN ${table} ${alias} ON ${alias}.import_id = i.id AND ${alias}.source = r."${key}"`;
  await sql.transaction([
    sql.query("DELETE FROM budget_imports WHERE user_id = $1 AND source = $2", [userId, source]),
    sql.query("INSERT INTO budget_imports (user_id, source, file_sha256) VALUES ($1, $2, $3)", [userId, source, hash]),
    insert("accounts", "user_id, name, kind, is_main, position, bank_id, import_id, source", {
      columns: `i.user_id, r.name, r.kind, r.main, r.position,
        (SELECT b.id FROM banks b WHERE b.user_id = i.user_id AND b.trip_id IS NULL AND lower(b.name) = lower(r.bank) ORDER BY b.id LIMIT 1), i.id, r.key`,
      types: "name text, kind text, main boolean, position int, bank text, key text",
    }, budget.accounts),
    sql.query(
      `UPDATE accounts a SET parent_id = p.id FROM jsonb_to_recordset($3::jsonb) AS r(key text, parent text), budget_imports i, accounts p
       WHERE i.user_id = $1 AND i.source = $2 AND a.import_id = i.id AND a.source = r.key AND p.import_id = i.id AND p.source = r.parent`,
      [userId, source, JSON.stringify(budget.accounts)],
    ),
    insert("account_months", "account_id, month, balance, card_limit", {
      columns: `a.id, (r.month || '-01')::date, r.balance, r."cardLimit"`,
      types: `account text, month text, balance numeric, "cardLimit" numeric`,
      joins: "JOIN accounts a ON a.import_id = i.id AND a.source = r.account",
    }, budget.accountMonths),
    insert("budget_lines", "user_id, month, section, kind, name, amount, currency, done, account_id, position, to_check, note, import_id, source", {
      columns: `i.user_id, (r.month || '-01')::date, r.section, r.kind, r.name, r.amount, r.currency, r.done, a.id, r.position, r."toCheck", r.note, i.id, r.source`,
      types: `month text, section text, kind text, name text, amount numeric, currency text, done boolean, account text, position int, "toCheck" boolean, note text, source text`,
      joins: joined("accounts", "account", "a"),
    }, budget.lines),
    insert("exchanges", "user_id, month, date, person, sent, sent_currency, received, received_currency, rate, went_to, to_check, note, import_id, source", {
      columns: `i.user_id, (r.month || '-01')::date, r.date, r.person, r.sent, r."sentCurrency", r.received, r."receivedCurrency", r.rate, r."wentTo", r."toCheck", r.note, i.id, r.source`,
      types: `month text, date date, person text, sent numeric, "sentCurrency" text, received numeric, "receivedCurrency" text, rate numeric, "wentTo" text, "toCheck" boolean, note text, source text`,
    }, budget.exchanges),
    insert("budget_entries", "user_id, month, date, kind, name, amount, currency, account_id, line_id, exchange_id, spending, friend_share, friends, position, to_check, note, import_id, source", {
      columns: `i.user_id, (r.month || '-01')::date, r.date, r.kind, r.name, r.amount, r.currency, a.id, l.id, x.id, r.spending, r."friendShare", r.friends, r.position, r."toCheck", r.note, i.id, r.source`,
      types: `month text, date date, kind text, name text, amount numeric, currency text, account text, line text, exchange text, spending boolean, "friendShare" numeric, friends text, position int, "toCheck" boolean, note text, source text`,
      joins: [joined("accounts", "account", "a"), joined("budget_lines", "line", "l"), joined("exchanges", "exchange", "x")].join(" "),
    }, budget.entries),
  ]);
}

/** Reads back what is stored now, so a wrong import is noticed here and not in the app. */
async function verify(sql, userId, source, budget) {
  const rows = await sql.query(
    `SELECT to_char(l.month, 'YYYY-MM') AS month, l.section AS what, count(*)::int AS rows, sum(l.amount)::float AS total
     FROM budget_lines l JOIN budget_imports i ON i.id = l.import_id WHERE i.user_id = $1 AND i.source = $2 GROUP BY 1, 2
     UNION ALL
     SELECT to_char(e.month, 'YYYY-MM'), 'entries', count(*)::int, sum(e.amount)::float
     FROM budget_entries e JOIN budget_imports i ON i.id = e.import_id WHERE i.user_id = $1 AND i.source = $2 GROUP BY 1`,
    [userId, source],
  );
  const stored = new Map(rows.map((row) => [`${row.month} ${row.what}`, row]));
  const expected = new Map();
  for (const row of [...budget.lines, ...budget.entries]) {
    const key = `${row.month} ${row.section ?? "entries"}`;
    const { rows: count, total } = expected.get(key) ?? { rows: 0, total: 0 };
    expected.set(key, { rows: count + 1, total: total + row.amount });
  }
  const wrong = [...expected].filter(([key, want]) => {
    const got = stored.get(key);
    return !got || got.rows !== want.rows || Math.abs(got.total - want.total) > 0.0001;
  });
  if (wrong.length > 0 || stored.size !== expected.size) {
    throw new Error(`What was stored doesn't match the file: ${wrong.map(([key]) => key).join(", ")}. Use --remove to take it out.`);
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { user: { type: "string" }, write: { type: "boolean", default: false }, remove: { type: "string" }, help: { type: "boolean" } },
  });
  if (values.help || (!values.remove && positionals.length !== 2)) return console.log(USAGE);
  if (values.write && !values.user) throw new Error("--write needs --user <login>.");

  if (values.remove) {
    if (!values.write) throw new Error("--remove needs --user <login> and --write.");
    const sql = connect();
    const gone = await sql.query("DELETE FROM budget_imports WHERE user_id = $1 AND source = $2 RETURNING id", [
      await findUser(sql, values.user),
      values.remove,
    ]);
    return console.log(gone.length > 0 ? `Removed the import "${values.remove}".` : `There is no import "${values.remove}".`);
  }

  const [file, map] = await Promise.all([readFile(positionals[0]), readFile(positionals[1], "utf8").then(JSON.parse)]);
  const budget = readBudget(readWorkbook(file), map);
  report(budget);
  if (!values.write) return console.log("\nNothing was written. Add --user <login> --write to import it.");

  const sql = connect();
  const userId = await findUser(sql, values.user);
  await write(sql, userId, { source: map.source, hash: createHash("sha256").update(file).digest("hex"), budget });
  await verify(sql, userId, map.source, budget);
  console.log(`\nImported as "${map.source}": ${budget.lines.length} lines and ${budget.entries.length} rows behind them, read back and equal to the file.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
