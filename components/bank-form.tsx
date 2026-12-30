"use client";

import { toast } from "sonner";
import { addBank, updateBank } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSubmit } from "@/hooks/use-submit";
import type { Bank } from "@/lib/data";

type Props = {
  bank?: Pick<Bank, "id" | "name" | "initialBalance">;
  /** Where a new bank goes: a trip, or null for the main tracker. */
  tripId?: number | null;
  onDone?: () => void;
};

export function BankForm({ bank, tripId = null, onDone }: Props) {
  const { error, pending, onSubmit } = useSubmit(
    bank ? updateBank.bind(null, bank.id) : addBank.bind(null, tripId),
    (form) => {
      toast.success(bank ? "Bank saved" : `Added ${new FormData(form).get("name")}`);
      onDone?.();
    },
  );

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <Field>
        <FieldLabel htmlFor="bank-name">Bank name</FieldLabel>
        <Input
          id="bank-name"
          name="name"
          defaultValue={bank?.name}
          required
          maxLength={60}
          autoComplete="off"
          autoFocus
          className="h-11 text-base md:text-base"
        />
        <FieldDescription>A bank, a wallet like eSewa, or just &ldquo;Cash&rdquo;.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="bank-balance">Initial balance (Rs)</FieldLabel>
        <Input
          id="bank-balance"
          name="initialBalance"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          defaultValue={bank?.initialBalance}
          required
          className="h-11 text-base md:text-base"
        />
        {bank && <FieldDescription>Add money you&rsquo;ve received since to keep the balance right.</FieldDescription>}
      </Field>
      {error && <FieldError>{error}</FieldError>}
      <Button size="lg" className="h-11 text-base" disabled={pending}>
        {pending ? "Saving…" : bank ? "Save bank" : "Add bank"}
      </Button>
    </form>
  );
}
