"use client";

import { useState } from "react";
import { removeBank } from "@/app/actions";
import { BankForm } from "@/components/bank-form";
import { AddMoney, MoneyAdded } from "@/components/bank-money";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useCurrency } from "@/components/currency";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { RowMenu } from "@/components/row-menu";
import type { Bank } from "@/lib/data";
import { cn } from "@/lib/utils";

export function BankCard({ bank, editable = false }: { bank: Bank; editable?: boolean }) {
  const { money } = useCurrency();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const overspent = bank.remaining < 0;
  const funds = bank.initialBalance + bank.added;
  const spentShare = funds > 0 ? Math.min(bank.spent / funds, 1) : bank.spent > 0 ? 1 : 0;
  const n = bank.expenseCount;

  return (
    <article className="rounded-lg border bg-card p-4">
      <div className={cn("flex items-center justify-between gap-2", editable && "-mt-1 -mr-2")}>
        <h3 className="truncate text-muted-foreground">{bank.name}</h3>
        {editable && (
          <RowMenu
            label={bank.name}
            onEdit={() => setEditing(true)}
            onRemove={() => setConfirming(true)}
            removeLabel="Remove"
          />
        )}
      </div>
      <p className={cn("text-2xl font-semibold tabular-nums", overspent && "text-destructive")}>
        {money(bank.remaining)}{" "}
        <span className="text-sm font-normal text-muted-foreground">{overspent ? "overspent" : "remaining"}</span>
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-[4px] bg-secondary" aria-hidden>
        <div
          className={cn("h-full", overspent ? "bg-destructive" : "bg-primary")}
          style={{ width: `${spentShare * 100}%` }}
        />
      </div>
      <dl className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm tabular-nums">
        <div className="flex gap-1.5">
          <dt className="text-muted-foreground">Spent</dt>
          <dd>{money(bank.spent)}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-muted-foreground">Initial</dt>
          <dd>{money(bank.initialBalance)}</dd>
        </div>
        {!editable && bank.added > 0 && (
          <div className="flex gap-1.5">
            <dt className="text-muted-foreground">Added</dt>
            <dd>{money(bank.added)}</dd>
          </div>
        )}
      </dl>

      {editable && (
        <>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <AddMoney bank={bank} />
            {bank.added > 0 && <MoneyAdded bank={bank} />}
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
        </>
      )}
    </article>
  );
}
