"use client";

import { toast } from "sonner";
import { addBank, updateBank } from "@/app/actions";
import { AmountField } from "@/components/amount-field";
import { SheetBody, sheetField, SheetFooter } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSubmit } from "@/hooks/use-submit";
import type { Bank } from "@/lib/data";
import { focusOnMount } from "@/lib/keyboard";

type Props = {
  bank?: Pick<Bank, "id" | "name" | "initialBalance" | "currency">;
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
    <form onSubmit={onSubmit} className="contents">
      <SheetBody className="grid gap-5">
        <Field>
          <FieldLabel htmlFor="bank-name">Bank name</FieldLabel>
          <Input
            id="bank-name"
            name="name"
            defaultValue={bank?.name}
            required
            maxLength={60}
            autoComplete="off"
            ref={focusOnMount}
            className={sheetField}
          />
          <FieldDescription>A bank, a wallet like eSewa, or just &ldquo;Cash&rdquo;.</FieldDescription>
        </Field>
        <AmountField
          name="initialBalance"
          label="Initial balance"
          initial={bank && { npr: bank.initialBalance, currency: bank.currency }}
          min="0"
        />
        {error && <FieldError>{error}</FieldError>}
      </SheetBody>
      <SheetFooter>
        <Button size="sheet" disabled={pending}>
          {pending ? "Saving…" : bank ? "Save bank" : "Add bank"}
        </Button>
      </SheetFooter>
    </form>
  );
}
