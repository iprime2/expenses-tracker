"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addDeposit, addTransfer, removeDeposit, removeTransfer, type ActionResult } from "@/app/actions";
import { AmountField } from "@/components/amount-field";
import { Balance, useBalances } from "@/components/balances";
import { useCurrency } from "@/components/currency";
import { ResponsiveDialog, SheetBody, sheetField, SheetFooter } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useSubmit } from "@/hooks/use-submit";
import { attempt } from "@/lib/attempt";
import type { Bank } from "@/lib/data";
import { dateLabel } from "@/lib/dates";
import { todayInNepal } from "@/lib/format";
import { cn } from "@/lib/utils";

const action = "h-11 flex-1 px-1 text-[15px] md:text-sm";

/** Tops a bank up. */
export function AddMoney({ bank }: { bank: Bank }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" aria-label={`Add money to ${bank.name}`} className={action} onClick={() => setOpen(true)}>
        Add money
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
    <form onSubmit={onSubmit} className="contents">
      <SheetBody className="grid gap-5">
        <AmountField name="amount" label="Amount" min="0.01" autoFocus />
        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel htmlFor="money-note">From (optional)</FieldLabel>
            <Input id="money-note" name="note" placeholder="Salary" maxLength={120} autoComplete="off" className={sheetField} />
          </Field>
          <Field>
            <FieldLabel htmlFor="money-date">Date</FieldLabel>
            <Input id="money-date" name="date" type="date" defaultValue={todayInNepal()} required className={sheetField} />
          </Field>
        </div>
        {error && <FieldError>{error}</FieldError>}
      </SheetBody>
      <SheetFooter>
        <Button size="sheet" disabled={pending}>
          {pending ? "Saving…" : "Add money"}
        </Button>
      </SheetFooter>
    </form>
  );
}

/** Moves money from this bank to another one of its tracker. */
export function MoveMoney({ bank, banks }: { bank: Bank; banks: Bank[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" aria-label={`Move money from ${bank.name}`} className={action} onClick={() => setOpen(true)}>
        Move money
      </Button>
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title="Move money"
        description="Changes both balances. It doesn’t count as spending."
      >
        <MoveForm from={bank} banks={banks} onDone={() => setOpen(false)} />
      </ResponsiveDialog>
    </>
  );
}

function MoveForm({ from, banks, onDone }: { from: Bank; banks: Bank[]; onDone: () => void }) {
  const others = banks.filter(({ id }) => id !== from.id);
  const [fromId, setFromId] = useState(String(from.id));
  // With only two banks there is nothing to choose.
  const [toId, setToId] = useState(others.length === 1 ? String(others[0]!.id) : "");
  const nameOf = (id: string) => banks.find((bank) => String(bank.id) === id)?.name;
  const { error, pending, onSubmit } = useSubmit(addTransfer, () => {
    toast.success(`Moved money from ${nameOf(fromId)} to ${nameOf(toId)}`);
    onDone();
  });

  // Choosing the bank on the other side swaps the two.
  function chooseFrom(id: string) {
    if (id === toId) setToId(fromId);
    setFromId(id);
  }
  function chooseTo(id: string) {
    if (id === fromId) setFromId(toId || String(others.find((bank) => String(bank.id) !== id)?.id ?? ""));
    setToId(id);
  }

  return (
    <form onSubmit={onSubmit} className="contents">
      <SheetBody className="grid gap-5">
        <AmountField name="amount" label="Amount" min="0.01" autoFocus />
        <div className="grid grid-cols-2 gap-4">
          <BankSelect name="fromBankId" label="From" banks={banks} value={fromId} onChange={chooseFrom} />
          <BankSelect name="toBankId" label="To" banks={banks} value={toId} onChange={chooseTo} />
        </div>
        <Field>
          <FieldLabel htmlFor="move-date">Date</FieldLabel>
          <Input id="move-date" name="date" type="date" defaultValue={todayInNepal()} required className={sheetField} />
        </Field>
        {error && <FieldError>{error}</FieldError>}
      </SheetBody>
      <SheetFooter>
        <Button size="sheet" disabled={pending}>
          {pending ? "Saving…" : "Move money"}
        </Button>
      </SheetFooter>
    </form>
  );
}

type BankSelectProps = {
  name: string;
  label: string;
  banks: Bank[];
  value: string;
  onChange: (id: string) => void;
};

function BankSelect({ name, label, banks, value, onChange }: BankSelectProps) {
  const chosen = banks.find((bank) => String(bank.id) === value);
  return (
    <Field>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <NativeSelect
        id={name}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
        aria-describedby={`${name}-balance`}
        className={`${sheetField} invalid:text-muted-foreground`}
      >
        <NativeSelectOption value="" disabled>
          Choose a bank
        </NativeSelectOption>
        {banks.map((bank) => (
          <NativeSelectOption key={bank.id} value={bank.id}>
            {bank.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <FieldDescription id={`${name}-balance`} className="tabular-nums">
        {chosen && (
          <>
            Has <Balance npr={chosen.remaining} />
          </>
        )}
      </FieldDescription>
    </Field>
  );
}

type Entry = { key: string; label: string; date: string; amount: number; remove: () => Promise<ActionResult> };

/** Everything put into a bank or moved in or out of it. Spending is listed with the expenses. */
export function MoneyHistory({ bank }: { bank: Bank }) {
  const [open, setOpen] = useState(false);
  const entries: Entry[] = [
    ...bank.deposits.map((deposit) => ({
      key: `deposit-${deposit.id}`,
      label: deposit.note || "Money added",
      date: deposit.date,
      amount: deposit.amount,
      remove: () => removeDeposit(deposit.id),
    })),
    ...bank.transfers.map(({ id, amount, date, incoming, other }) => ({
      key: `transfer-${id}`,
      label: `${incoming ? "From" : "To"} ${other ?? "a removed bank"}`,
      date,
      amount: incoming ? amount : -amount,
      remove: () => removeTransfer(id),
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  if (entries.length === 0) return null;

  return (
    <>
      <Button
        variant="quiet"
        aria-label={`History of ${bank.name}`}
        className="h-11 min-w-16 px-0 text-[15px]"
        onClick={() => setOpen(true)}
      >
        History
      </Button>
      <ResponsiveDialog open={open} onOpenChange={setOpen} title={`${bank.name} history`}>
        <SheetBody className="max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] md:max-h-[60dvh] md:overflow-y-auto">
          <ul>
            {entries.map(({ key, ...entry }) => (
              <EntryRow key={key} {...entry} onLastRemoved={entries.length === 1 ? () => setOpen(false) : undefined} />
            ))}
          </ul>
        </SheetBody>
      </ResponsiveDialog>
    </>
  );
}

function EntryRow({ label, date, amount, remove, onLastRemoved }: Omit<Entry, "key"> & { onLastRemoved?: () => void }) {
  const { money } = useCurrency();
  const { hidden } = useBalances();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const signed = `${amount > 0 ? "+" : ""}${money(amount)}`;
  /** Which entry, for messages. */
  const entry = (amount: string) => (hidden ? label : `${label}, ${amount}`);

  function confirm() {
    startTransition(async () => {
      const result = await attempt(remove);
      if (result.error) return void toast.error(result.error);
      toast.success(`Deleted ${entry(money(Math.abs(amount)))}`);
      onLastRemoved?.();
    });
  }

  return (
    <li className="flex min-h-15 items-center gap-3 border-t py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{label}</p>
        <p className="text-sm text-muted-foreground">{dateLabel(date)}</p>
      </div>
      <p className={cn("font-medium tabular-nums", !hidden && amount > 0 && "text-available")}>{hidden ? <Balance npr={amount} /> : signed}</p>
      {/* A second press instead of another dialog on top of this one. */}
      {confirming ? (
        <Button variant="destructive" autoFocus onClick={confirm} onBlur={() => !pending && setConfirming(false)} disabled={pending}>
          {pending ? "Deleting…" : "Delete"}
        </Button>
      ) : (
        <Button variant="ghost" size="icon-lg" aria-label={`Delete ${entry(signed)}`} className="text-muted-foreground" onClick={() => setConfirming(true)}>
          <Trash2 />
        </Button>
      )}
    </li>
  );
}
