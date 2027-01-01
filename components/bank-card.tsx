"use client";

import { useState, type ReactNode } from "react";
import { removeBank } from "@/app/actions";
import { BankBadge } from "@/components/badges";
import { Balance, BalanceState, useBalances } from "@/components/balances";
import { BankForm } from "@/components/bank-form";
import { AddMoney, MoneyHistory, MoveMoney } from "@/components/bank-money";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useCurrency } from "@/components/currency";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { RowMenu } from "@/components/row-menu";
import { Spent } from "@/components/spent";
import type { Bank } from "@/lib/data";

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex h-6 items-center justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** `banks` are all of the tracker's banks, which money can be moved to. */
export function BankCard({ bank, banks }: { bank: Bank; banks: Bank[] }) {
  const { money } = useCurrency();
  const { hidden } = useBalances();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const funds = bank.initialBalance + bank.added + bank.movedIn;
  const leftShare = funds > 0 ? Math.max(bank.remaining / funds, 0) : 0;
  const n = bank.expenseCount;
  // With what was spent, these make up the balance.
  const figures: [string, number][] = [
    ["Initial", bank.initialBalance],
    ...([
      ["Added", bank.added],
      ["Moved in", bank.movedIn],
      ["Moved out", bank.movedOut],
    ] as [string, number][]).filter(([, amount]) => amount > 0),
  ];

  return (
    <article className="@container rounded-xl border bg-card pt-1.5 pr-3 pb-3 pl-4">
      <div className="-mr-2 flex h-11 items-center justify-between gap-2">
        <h3 className="flex min-w-0">
          <BankBadge name={bank.name} color={bank.color} />
        </h3>
        <RowMenu
          label={bank.name}
          onEdit={() => setEditing(true)}
          onRemove={() => setConfirming(true)}
          removeLabel="Remove"
        />
      </div>
      <p className="tabular-nums">
        <Balance npr={bank.remaining} className="text-[28px] leading-8 font-semibold [font-stretch:88%]" />{" "}
        <span className="text-muted-foreground">
          <BalanceState npr={bank.remaining} />
        </span>
      </p>
      <div className="mt-2.5 mr-1 h-1.5 overflow-hidden rounded-[3px] bg-secondary" aria-hidden>
        <div className="h-full rounded-r-[3px] bg-available" style={{ width: hidden ? 0 : `${leftShare * 100}%` }} />
      </div>
      <dl className="mt-2.5 mr-1 text-sm tabular-nums">
        <Figure label="Spent"><Spent npr={bank.spent} /></Figure>
        {figures.map(([label, amount]) => (
          <Figure key={label} label={label}>
            <Balance npr={amount} available={false} />
          </Figure>
        ))}
      </dl>

      <div className="mt-3 mr-1 flex flex-wrap items-center gap-2 @max-[290px]:grid @max-[290px]:grid-cols-2 @max-[290px]:*:nth-3:col-span-2">
        <AddMoney bank={bank} />
        {banks.length > 1 && <MoveMoney bank={bank} banks={banks} />}
        <MoneyHistory bank={bank} />
      </div>
      <ResponsiveDialog open={editing} onOpenChange={setEditing} title="Edit bank">
        <BankForm bank={bank} onDone={() => setEditing(false)} />
      </ResponsiveDialog>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Remove ${bank.name}?`}
        description={
          n === 0
            ? `It has no expenses${bank.added > 0 ? ", but its record of money added goes too" : ", so nothing else changes"}.`
            : `This also permanently deletes its ${n === 1 ? "1 expense" : `${n} expenses`}, ${money(bank.spent)} in total${bank.added > 0 ? ", and its record of money added" : ""}.`
        }
        confirmLabel={n === 0 ? "Remove bank" : "Remove bank and expenses"}
        doneMessage={`Removed ${bank.name}`}
        action={() => removeBank(bank.id, n)}
      />
    </article>
  );
}
