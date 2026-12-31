"use client";

import { useState } from "react";
import { removeBank } from "@/app/actions";
import { BankBadge } from "@/components/badges";
import { BankForm } from "@/components/bank-form";
import { AddMoney, MoneyHistory, MoveMoney } from "@/components/bank-money";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useCurrency } from "@/components/currency";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { RowMenu } from "@/components/row-menu";
import type { Bank } from "@/lib/data";
import { cn } from "@/lib/utils";

/** `banks` are all of the tracker's banks, which money can be moved to. */
export function BankCard({ bank, banks }: { bank: Bank; banks: Bank[] }) {
  const { money } = useCurrency();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const overspent = bank.remaining < 0;
  const funds = bank.initialBalance + bank.added + bank.movedIn;
  const leftShare = funds > 0 ? Math.max(bank.remaining / funds, 0) : 0;
  const n = bank.expenseCount;
  // Together these make up the balance.
  const figures: [string, number][] = [
    ["Spent", bank.spent],
    ["Initial", bank.initialBalance],
    ...([
      ["Added", bank.added],
      ["Moved in", bank.movedIn],
      ["Moved out", bank.movedOut],
    ] as [string, number][]).filter(([, amount]) => amount > 0),
  ];

  return (
    <article className="rounded-lg border bg-card p-4">
      <div className="-mt-1 -mr-2 flex items-center justify-between gap-2">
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
      <p className={cn("text-2xl font-semibold tabular-nums", overspent && "text-destructive")}>
        {money(bank.remaining)}{" "}
        <span className="text-sm font-normal text-muted-foreground">{overspent ? "overspent" : "remaining"}</span>
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-[4px] bg-secondary" aria-hidden>
        <div className="h-full bg-primary" style={{ width: `${leftShare * 100}%` }} />
      </div>
      <dl className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm tabular-nums">
        {figures.map(([label, amount]) => (
          <div key={label} className="flex gap-1.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd>{money(amount)}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 flex flex-wrap items-center gap-2">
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
