"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addDeposit, removeDeposit } from "@/app/actions";
import { AmountField } from "@/components/amount-field";
import { useCurrency } from "@/components/currency";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSubmit } from "@/hooks/use-submit";
import type { Bank, Deposit } from "@/lib/data";
import { dateLabel } from "@/lib/dates";
import { todayInNepal } from "@/lib/format";

const control = "h-11 text-base md:text-base";

/** Tops a bank up. */
export function AddMoney({ bank }: { bank: Bank }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" aria-label={`Add money to ${bank.name}`} onClick={() => setOpen(true)}>
        <Plus /> Add money
      </Button>
      <ResponsiveDialog open={open} onOpenChange={setOpen} title={`Add money to ${bank.name}`}>
        <MoneyForm bank={bank} onDone={() => setOpen(false)} />
      </ResponsiveDialog>
    </>
  );
}

function MoneyForm({ bank, onDone }: { bank: Bank; onDone: () => void }) {
  const { error, pending, onSubmit } = useSubmit(addDeposit.bind(null, bank.id), () => {
    toast.success(`Added money to ${bank.name}`);
    onDone();
  });
  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <AmountField name="amount" label="Amount" min="0.01" autoFocus />
      <div className="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel htmlFor="money-note">From (optional)</FieldLabel>
          <Input id="money-note" name="note" placeholder="Salary" maxLength={120} autoComplete="off" className={control} />
        </Field>
        <Field>
          <FieldLabel htmlFor="money-date">Date</FieldLabel>
          <Input id="money-date" name="date" type="date" defaultValue={todayInNepal()} required className={control} />
        </Field>
      </div>
      {error && <FieldError>{error}</FieldError>}
      <Button size="lg" className="h-11 text-base" disabled={pending}>
        {pending ? "Saving…" : "Add money"}
      </Button>
    </form>
  );
}

/** The total added, which opens the entries behind it. */
export function MoneyAdded({ bank }: { bank: Bank }) {
  const { money } = useCurrency();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="link" className="px-0 tabular-nums" onClick={() => setOpen(true)}>
        {money(bank.added)} added
      </Button>
      <ResponsiveDialog open={open} onOpenChange={setOpen} title={`Money added to ${bank.name}`}>
        <ul className="-my-2 max-h-[60dvh] divide-y overflow-y-auto">
          {bank.deposits.map((deposit) => (
            <DepositRow key={deposit.id} deposit={deposit} onLastRemoved={bank.deposits.length === 1 ? () => setOpen(false) : undefined} />
          ))}
        </ul>
      </ResponsiveDialog>
    </>
  );
}

function DepositRow({ deposit, onLastRemoved }: { deposit: Deposit; onLastRemoved?: () => void }) {
  const { money } = useCurrency();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const label = deposit.note || "Money added";

  function remove() {
    startTransition(async () => {
      const result = await removeDeposit(deposit.id);
      if (result.error) return void toast.error(result.error);
      toast.success(`Deleted ${money(deposit.amount)}`);
      onLastRemoved?.();
    });
  }

  return (
    <li className="flex min-h-15 items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{label}</p>
        <p className="text-sm text-muted-foreground">{dateLabel(deposit.date)}</p>
      </div>
      <p className="font-medium tabular-nums">{money(deposit.amount)}</p>
      {/* A second press instead of another dialog on top of this one. */}
      {confirming ? (
        <Button variant="destructive" autoFocus onClick={remove} onBlur={() => !pending && setConfirming(false)} disabled={pending}>
          {pending ? "Deleting…" : "Delete"}
        </Button>
      ) : (
        <Button variant="ghost" size="icon-lg" aria-label={`Delete ${label}, ${money(deposit.amount)}`} className="text-muted-foreground" onClick={() => setConfirming(true)}>
          <Trash2 />
        </Button>
      )}
    </li>
  );
}
