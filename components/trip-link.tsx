"use client";

import { Link2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { linkTrip, unlinkTrip } from "@/app/actions";
import { ResponsiveDialog, SheetBody, sheetField, SheetFooter } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useSubmit } from "@/hooks/use-submit";
import { attempt } from "@/lib/attempt";
import { EXPENSE_TYPES, type ExpenseType } from "@/lib/constants";
import type { Trip } from "@/lib/data";
import { dateLabel } from "@/lib/dates";
import { todayInNepal } from "@/lib/format";

const DEFAULT_TYPE: ExpenseType = "Travel";

/** Says whether the trip counts in the main tracker, and links or unlinks it. */
export function TripLink({ trip }: { trip: Trip }) {
  const [open, setOpen] = useState(false);
  const [unlinking, startUnlink] = useTransition();
  const { link } = trip;

  function unlink() {
    startUnlink(async () => {
      const result = await attempt(() => unlinkTrip(trip.id));
      if (result.error) toast.error(result.error);
      else toast.success(`Unlinked ${trip.name}`);
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border p-4">
      <p className="min-w-0 flex-1 basis-64 text-sm text-muted-foreground">
        {link
          ? `Linked to the main tracker as one ${link.type} expense on ${dateLabel(link.date)}. The amount follows this trip’s total.`
          : "Tracked separately. Nothing here counts in the main tracker until you link it."}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => setOpen(true)} disabled={unlinking}>
          {link ? (
            "Edit link"
          ) : (
            <>
              <Link2 /> Link to main tracker
            </>
          )}
        </Button>
        {link && (
          <Button variant="ghost" onClick={unlink} disabled={unlinking}>
            {unlinking ? "Unlinking…" : "Unlink"}
          </Button>
        )}
      </div>
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title={link ? "Edit link" : "Link to main tracker"}
        description={`${trip.name} appears there as one expense. Its details and banks stay here.`}
      >
        <LinkForm trip={trip} onDone={() => setOpen(false)} />
      </ResponsiveDialog>
    </div>
  );
}

function LinkForm({ trip, onDone }: { trip: Trip; onDone: () => void }) {
  const { error, pending, onSubmit } = useSubmit(linkTrip.bind(null, trip.id), () => {
    toast.success(trip.link ? "Link saved" : `Linked ${trip.name}`);
    onDone();
  });
  return (
    <form onSubmit={onSubmit} className="contents">
      <SheetBody className="grid grid-cols-2 gap-x-4 gap-y-5">
        <Field>
          <FieldLabel htmlFor="link-type">Count it as</FieldLabel>
          <NativeSelect id="link-type" name="type" defaultValue={trip.link?.type ?? DEFAULT_TYPE} className={sheetField}>
            {EXPENSE_TYPES.map((type) => (
              <NativeSelectOption key={type} value={type}>
                {type}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="link-date">On</FieldLabel>
          <Input
            id="link-date"
            name="date"
            type="date"
            defaultValue={trip.link?.date ?? trip.lastDate ?? todayInNepal()}
            required
            className={sheetField}
          />
        </Field>
        {error && <FieldError className="col-span-2">{error}</FieldError>}
      </SheetBody>
      <SheetFooter>
        <Button size="sheet" disabled={pending}>
          {pending ? "Saving…" : trip.link ? "Save link" : "Link trip"}
        </Button>
      </SheetFooter>
    </form>
  );
}
