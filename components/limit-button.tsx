"use client";

import { Target } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { removeLimit, setLimit } from "@/app/actions";
import { AmountField } from "@/components/amount-field";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { useSubmit } from "@/hooks/use-submit";
import type { Limit } from "@/lib/data";

/** Sets the monthly limit, or changes or removes it once there is one. */
export function LimitButton({ month, limit }: { month: string; limit?: Limit }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {limit ? (
        <Button variant="link" className="px-0" onClick={() => setOpen(true)}>
          Change limit
        </Button>
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <Target /> Set a monthly limit
        </Button>
      )}
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title={limit ? "Change monthly limit" : "Set a monthly limit"}
        description={`For all main tracker spending, linked trips included. It applies to ${month} and every month after.`}
      >
        <LimitForm limit={limit} onDone={() => setOpen(false)} />
      </ResponsiveDialog>
    </>
  );
}

function LimitForm({ limit, onDone }: { limit?: Limit; onDone: () => void }) {
  const [removing, startRemoving] = useTransition();
  const { error, pending, onSubmit } = useSubmit(setLimit, () => {
    toast.success("Limit saved");
    onDone();
  });

  function remove() {
    startRemoving(async () => {
      const result = await removeLimit();
      if (result.error) return void toast.error(result.error);
      toast.success("Limit removed");
      onDone();
    });
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <AmountField
        name="amount"
        label="Limit"
        initial={limit && { npr: limit.amount, currency: limit.currency }}
        min="0.01"
        autoFocus
      />
      {error && <FieldError>{error}</FieldError>}
      <div className="grid gap-2">
        <Button size="lg" className="h-11 text-base" disabled={pending || removing}>
          {pending ? "Saving…" : "Save limit"}
        </Button>
        {limit && (
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="h-11 text-base text-destructive"
            onClick={remove}
            disabled={pending || removing}
          >
            {removing ? "Removing…" : "Remove limit"}
          </Button>
        )}
      </div>
    </form>
  );
}
