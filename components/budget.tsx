import { Circle, CircleCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Balance } from "@/components/balances";
import { Fold } from "@/components/fold";
import { Meter } from "@/components/meter";
import { SectionHeading } from "@/components/section";
import { Spent } from "@/components/spent";
import { isPrivate, npr, shortBy, type BudgetEntry, type BudgetLine, type BudgetMonth, type Money } from "@/lib/budget";
import { getMoney } from "@/lib/currency";
import { dayLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/format";

const quiet = "text-sm leading-5 text-muted-foreground";

const CheckBadge = () => (
  <span className="inline-flex h-5.5 shrink-0 items-center rounded-sm bg-primary/15 px-1.5 text-sm font-medium text-primary">To check</span>
);

type RowProps = {
  name: string;
  amount: ReactNode;
  notes?: (string | null | false | undefined)[];
  toCheck?: boolean;
  /** Shown before the name. */
  icon?: ReactNode;
};

/** One ruled line: what it is, what there is to say about it, and its amount. Nothing to press yet. */
function Row({ name, amount, notes = [], toCheck = false, icon }: RowProps) {
  const said = notes.filter(Boolean);
  return (
    <li className="bleed flex min-h-11.5 gap-3 border-t py-[11px]">
      {icon}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-[22px] wrap-anywhere">
          {name}
          {toCheck && <CheckBadge />}
        </span>
        {said.map((note, i) => (
          <span key={i} className={`block ${quiet} wrap-anywhere`}>
            {note}
          </span>
        ))}
      </span>
      <span className="shrink-0 leading-[22px] font-medium tabular-nums">{amount}</span>
    </li>
  );
}

/** What a plan line or a row costs. What hiding balances covers, and money coming in, isn't shown as spent. */
function Amount({ row }: { row: Money & { kind: string; section?: string } }) {
  return isPrivate(row) ? <Balance npr={npr(row)} available={false} /> : <Spent npr={npr(row)} />;
}

function Tick({ line }: { line: BudgetLine }) {
  const Icon = line.done ? CircleCheck : Circle;
  const label = line.section === "income" ? (line.done ? "Received" : "Not received yet") : line.done ? "Done" : "Not done yet";
  return (
    <span className="flex h-[22px] items-center">
      <Icon className={`size-5 ${line.done ? "text-available" : "text-muted-foreground"}`} aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

const lineRow = (line: BudgetLine) => (
  <Row key={line.id} name={line.name} icon={<Tick line={line} />} amount={<Amount row={line} />} notes={[line.note]} toCheck={line.toCheck} />
);

function entryRow(entry: BudgetEntry) {
  const { friendShare, currency } = entry;
  return (
    <Row
      key={entry.id}
      name={entry.name}
      amount={<Amount row={entry} />}
      toCheck={entry.toCheck}
      notes={[
        entry.date && dayLabel(entry.date),
        currency === "NPR" && entry.kind !== "move" && `${formatMoney(entry.amount, "NPR")} when it was paid`,
        friendShare !== null &&
          `${formatMoney(npr({ amount: friendShare, currency }), currency)} of it is for ${entry.friends || "friends"}`,
        entry.exchangeId !== null && (entry.spending ? "Changed into another currency, then spent" : "Changed into another currency, not spent"),
        entry.note,
      ]}
    />
  );
}

const Total = ({ children }: { children: ReactNode }) => (
  <p className="shrink-0 text-xl leading-6 font-semibold tabular-nums [font-stretch:90%]">{children}</p>
);

type SectionProps = { id: string; title: string; total?: ReactNode; children: ReactNode };

function Section({ id, title, total, children }: SectionProps) {
  return (
    <section aria-labelledby={id}>
      <SectionHeading id={id} title={title}>
        {total}
      </SectionHeading>
      {children}
    </section>
  );
}

export function ToCheck({ rows }: { rows: BudgetMonth["toCheck"] }) {
  if (rows.length === 0) return null;
  return (
    <Section id="to-check" title={rows.length === 1 ? "1 row to check" : `${rows.length} rows to check`}>
      <Fold
        first={3}
        label={`See all ${rows.length}`}
        items={rows.map((row) => (
          <Row key={row.key} name={row.name} amount={<Amount row={row} />} notes={[row.note]} />
        ))}
      />
    </Section>
  );
}

export function Income({ month }: { month: BudgetMonth }) {
  return (
    <Section id="income" title="Income" total={<Total><Balance npr={month.moneyIn} available={false} /></Total>}>
      <ul>{month.income.map(lineRow)}</ul>
    </Section>
  );
}

export function Plan({ month }: { month: BudgetMonth }) {
  return (
    <Section
      id="plan"
      title="Plan"
      total={<Total><Balance npr={month.planned} available={false} /></Total>}
    >
      <p className={`pb-2 ${quiet}`}>
        {month.planDone} of {month.planCount} done
      </p>
      <ul>{month.plan.map(lineRow)}</ul>
    </Section>
  );
}

export async function Cards({ cards }: { cards: BudgetMonth["cards"] }) {
  const money = await getMoney();
  if (cards.length === 0) return null;
  return (
    <Section id="cards" title="Cards">
      <ul>
        {cards.map(({ key, name, rows, bill, paidEarly, limit, overShare }) => (
          <li key={key}>
            <div className="bleed border-t py-3">
              <p className="flex items-baseline justify-between gap-4 leading-[22px] font-medium">
                {name} <Spent npr={bill} className="tabular-nums" />
              </p>
              {limit !== null && (
                <div className="mt-2">
                  <Meter spent={Math.max(bill, 0)} limit={limit} size="sm" />
                </div>
              )}
              <p className={`mt-1.5 ${quiet} tabular-nums empty:hidden`}>
                {[
                  limit !== null && `Limit ${money(limit)}.`,
                  paidEarly > 0 && `${money(paidEarly)} was paid early.`,
                  overShare > 0 && `${money(overShare)} over 29% of the limit.`,
                ]
                  .filter(Boolean)
                  .join(" ")}
              </p>
            </div>
            <Fold first={0} label={rows.length === 1 ? "See 1 charge" : `See ${rows.length} charges`} items={rows.map(entryRow)} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

type List = BudgetMonth["personal"];

async function ListNote({ list }: { list: List }) {
  const money = await getMoney();
  const said = [
    list.moved !== 0 && `${money(list.moved)} of it only moved, so ${money(list.total - list.moved)} was spent.`,
    list.friends > 0 && `Friends’ part is ${money(list.friends)}.`,
    list.rows.every(({ date }) => date === null) && "Days weren’t written down, so none of this is on the calendar.",
  ].filter(Boolean);
  return said.length > 0 && <p className={`pb-2 ${quiet} tabular-nums`}>{said.join(" ")}</p>;
}

export function Personal({ personal }: { personal: List }) {
  if (personal.rows.length === 0) return null;
  return (
    <Section id="personal" title="Personal spending" total={<Total><Spent npr={personal.total} /></Total>}>
      <ListNote list={personal} />
      <Fold first={6} label={`See all ${personal.rows.length}`} items={personal.rows.map(entryRow)} />
    </Section>
  );
}

/** Other plan lines that are made of several things, such as a trip. */
export function Lists({ lists }: { lists: BudgetMonth["lists"] }) {
  return lists
    .filter(({ kind }) => kind !== "investment")
    .map((list) => (
      <Section key={list.id} id={`list-${list.id}`} title={list.name} total={<Total><Spent npr={list.total} /></Total>}>
        <Fold first={0} label={list.rows.length === 1 ? "See 1 row" : `See ${list.rows.length} rows`} items={list.rows.map(entryRow)} />
      </Section>
    ));
}

export function Savings({ month }: { month: BudgetMonth }) {
  const { savings, setAside, banks } = month;
  const bankName = (id: number | null) => banks.find((bank) => bank.id === id)?.name;
  return (
    <>
      {(savings.length > 0 || setAside.length > 0) && (
        <Section id="savings" title="Savings">
          <ul>
            {setAside.map(({ id, name, parentId, balance }) => (
              <Row key={id} name={name} amount={<Balance npr={balance} />} notes={[bankName(parentId) && `Set aside in ${bankName(parentId)}`]} />
            ))}
          </ul>
          {savings.map(({ id, name, balance, moves }) => (
            <div key={id}>
              <ul>
                <Row name={name} amount={<Balance npr={balance} />} notes={[moves.length === 0 ? "Nothing went in or out this month" : "At the end of the month"]} />
              </ul>
              {moves.length > 0 && (
                <Fold
                  first={0}
                  label={moves.length === 1 ? "See what went in or out" : `See ${moves.length} times money went in or out`}
                  items={moves.map((move) => entryRow({ ...move, note: [!move.date && "Day not known", move.note].filter(Boolean).join(". ") }))}
                />
              )}
            </div>
          ))}
        </Section>
      )}
      {banks.length > 0 && (
        <Section id="banks-hold" title="Should be in the bank">
          <ul>
            {banks.map(({ id, name, aside, isMain, holds }) => (
              <Row key={id} name={name} amount={<Balance npr={holds} />} notes={[isMain ? (aside > 0 ? "In hand and set aside" : "In hand") : "Set aside"]} />
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

export function Investments({ month }: { month: BudgetMonth }) {
  const bought = month.lists.filter(({ kind }) => kind === "investment").flatMap(({ rows }) => rows);
  if (month.investments.length === 0 && bought.length === 0) return null;
  return (
    <Section id="investments" title="Investments" total={month.investments.length > 0 && <Total><Balance npr={month.invested} /></Total>}>
      {month.investments.length > 0 && <p className={`pb-2 ${quiet}`}>What went in, not what it is worth today.</p>}
      <ul>
        {month.investments.map(({ id, name, balance }) => (
          <Row key={id} name={name} amount={<Balance npr={balance} />} />
        ))}
      </ul>
      {bought.length > 0 && (
        <Fold
          first={0}
          label={bought.length === 1 ? "See what was bought" : `See ${bought.length} bought this month`}
          items={bought.map((entry) => (
            <Row key={entry.id} name={entry.name} amount={<Balance npr={npr(entry)} available={false} />} notes={[entry.note]} toCheck={entry.toCheck} />
          ))}
        />
      )}
    </Section>
  );
}

export function Exchanges({ exchanges }: { exchanges: BudgetMonth["exchanges"] }) {
  if (exchanges.length === 0) return null;
  return (
    <Section id="exchanges" title="Exchanged">
      <ul>
        {exchanges.map((exchange) => {
          const short = shortBy(exchange);
          const as = (amount: number, currency: Money["currency"]) => <Balance npr={npr({ amount, currency })} as={currency} available={false} />;
          return (
            <li key={exchange.id} className="bleed border-t py-[11px] tabular-nums">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-[22px] font-medium">
                <span>
                  {exchange.sent === null ? "Source not known" : as(exchange.sent, exchange.sentCurrency)} <span aria-hidden>→</span>
                  <span className="sr-only"> became </span> {as(exchange.received, exchange.receivedCurrency)}
                </span>
                {exchange.toCheck && <CheckBadge />}
              </p>
              <p className={quiet}>
                {[
                  exchange.date && dayLabel(exchange.date),
                  exchange.person && `With ${exchange.person}`,
                  exchange.rate !== null && `Rate ${exchange.rate}`,
                  exchange.wentTo && `Went to ${exchange.wentTo}`,
                ]
                  .filter(Boolean)
                  .join(". ")}
                .
              </p>
              {short !== null && (
                <p className="text-sm leading-5">
                  {as(short, exchange.receivedCurrency)} less than the rate gives.
                </p>
              )}
              {exchange.note && <p className={quiet}>{exchange.note}</p>}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
