"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { removeLimit, removeTypeLimit, setLimit, setTypeLimit } from "@/app/actions";
import { AmountField } from "@/components/amount-field";
import { ResponsiveDialog, SheetBody, sheetField, SheetFooter } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useSubmit } from "@/hooks/use-submit";
import { attempt } from "@/lib/attempt";
import type { Limit } from "@/lib/data";

/** Sets the monthly limit, or changes or removes it once there is one. */
export function LimitButton({ month, limit }: { month: string; limit?: Limit }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {limit ? (
        <Button variant="quiet" className="-my-2.5 h-11 px-0" onClick={() => setOpen(true)}>
          Change limit
        </Button>
      ) : (
        <Button variant="ghost" size="row" className="mt-1" onClick={() => setOpen(true)}>
          <Plus className="text-primary" /> Set a monthly limit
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

/** Adds a limit to one of the types that has none yet. */
export function AddTypeLimit({ month, types }: { month: string; types: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="quiet" className="-my-2.5 h-11 px-0 text-[15px]" onClick={() => setOpen(true)}>
        Add limit
      </Button>
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title="Limit a type"
        description={`For one type of main tracker spending. It applies to ${month} and every month after.`}
      >
        <LimitForm types={types} onDone={() => setOpen(false)} />
      </ResponsiveDialog>
    </>
  );
}

/** A type's row, which opens its limit for changing or removing. */
export function EditTypeLimit({ month, type, limit, children }: { month: string; type: string; limit: Limit; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative block w-full px-4 pt-[11px] pb-[13px] text-left transition-colors duration-[80ms] outline-none hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-accent"
      >
        <span className="sr-only">Change limit:</span>
        {children}
        <Pencil className="absolute right-4 bottom-4 size-4 text-muted-foreground" aria-hidden />
      </button>
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title={`Change ${type} limit`}
        description={`It applies to ${month} and every month after.`}
      >
        <LimitForm type={type} limit={limit} onDone={() => setOpen(false)} />
      </ResponsiveDialog>
    </>
  );
}

type FormProps = {
  limit?: Limit;
  /** The one type it limits, or a choice of types for a new limit. All spending if neither is given. */
  type?: string;
  types?: string[];
  onDone: () => void;
};

function LimitForm({ limit, type, types, onDone }: FormProps) {
  const [removing, startRemoving] = useTransition();
  const { error, pending, onSubmit } = useSubmit(type || types ? setTypeLimit : setLimit, (form) => {
    const name = new FormData(form).get("type");
    toast.success(name ? `${name} limit saved` : "Limit saved");
    onDone();
  });

  function remove() {
    startRemoving(async () => {
      const result = await attempt(() => (type ? removeTypeLimit(type) : removeLimit()));
      if (result.error) return void toast.error(result.error);
      toast.success(type ? `${type} limit removed` : "Limit removed");
      onDone();
    });
  }

  return (
    <form onSubmit={onSubmit} className="contents">
      <SheetBody className="grid gap-5">
        {type && <input type="hidden" name="type" value={type} />}
        {types && (
          <Field>
            <FieldLabel htmlFor="limit-type">Type</FieldLabel>
            <NativeSelect
              id="limit-type"
              name="type"
              defaultValue=""
              required
              className={`${sheetField} invalid:text-muted-foreground`}
            >
              <NativeSelectOption value="" disabled>
                Choose a type
              </NativeSelectOption>
              {types.map((option) => (
                <NativeSelectOption key={option} value={option}>
                  {option}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        )}
        <AmountField
          name="amount"
          label="Limit"
          initial={limit && { npr: limit.amount, currency: limit.currency }}
          min="0.01"
          autoFocus={!types}
        />
        {error && <FieldError>{error}</FieldError>}
        {limit && (
          <Button
            type="button"
            variant="ghost"
            size="row"
            className="-mt-5 text-destructive"
            onClick={remove}
            disabled={pending || removing}
          >
            <Trash2 /> {removing ? "Removing…" : "Remove limit"}
          </Button>
        )}
      </SheetBody>
      <SheetFooter>
        <Button size="sheet" disabled={pending || removing}>
          {pending ? "Saving…" : "Save limit"}
        </Button>
      </SheetFooter>
    </form>
  );
}
