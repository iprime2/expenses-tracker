"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { addTrip, removeTrip, updateTrip } from "@/app/actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { RowMenu } from "@/components/row-menu";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSubmit } from "@/hooks/use-submit";
import type { Trip } from "@/lib/data";
import { focusOnMount } from "@/lib/keyboard";

function TripForm({ trip, onDone }: { trip?: Pick<Trip, "id" | "name">; onDone?: () => void }) {
  // Adding a trip goes straight to its page, so only a rename reaches the callback.
  const { error, pending, onSubmit } = useSubmit(trip ? updateTrip.bind(null, trip.id) : addTrip, () => {
    toast.success("Trip saved");
    onDone?.();
  });
  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <Field>
        <FieldLabel htmlFor="trip-name">Trip name</FieldLabel>
        <Input
          id="trip-name"
          name="name"
          defaultValue={trip?.name}
          placeholder="Pokhara with family"
          required
          maxLength={60}
          autoComplete="off"
          ref={focusOnMount}
          className="h-11 text-base md:text-base"
        />
      </Field>
      {error && <FieldError>{error}</FieldError>}
      <Button size="lg" className="h-11 text-base" disabled={pending}>
        {pending ? "Saving…" : trip ? "Save trip" : "Add trip"}
      </Button>
    </form>
  );
}

export function AddTripButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" onClick={() => setOpen(true)}>
        <Plus /> Add trip
      </Button>
      <ResponsiveDialog open={open} onOpenChange={setOpen} title="Add trip">
        <TripForm />
      </ResponsiveDialog>
    </>
  );
}

export function TripMenu({ trip, bankCount }: { trip: Trip; bankCount: number }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const n = trip.expenseCount;
  const contents = [
    bankCount > 0 && (bankCount === 1 ? "1 bank" : `${bankCount} banks`),
    n > 0 && (n === 1 ? "1 expense" : `${n} expenses`),
  ].filter(Boolean);
  return (
    <>
      <RowMenu label={trip.name} onEdit={() => setEditing(true)} onRemove={() => setConfirming(true)} removeLabel="Remove" />
      <ResponsiveDialog open={editing} onOpenChange={setEditing} title="Edit trip">
        <TripForm trip={trip} onDone={() => setEditing(false)} />
      </ResponsiveDialog>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Remove ${trip.name}?`}
        description={
          contents.length === 0
            ? "It has no banks or expenses, so nothing else changes."
            : `This also permanently deletes its ${contents.join(" and ")}. Your main tracker’s banks don’t change.`
        }
        confirmLabel="Remove trip"
        doneMessage={`Removed ${trip.name}`}
        action={() => removeTrip(trip.id, n)}
      />
    </>
  );
}
