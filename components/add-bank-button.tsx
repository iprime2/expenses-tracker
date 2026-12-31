"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { BankForm } from "@/components/bank-form";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";

type Props = {
  /** The trip the bank is for. Leave out for the main tracker. */
  trip?: { id: number; name: string };
  variant?: "default" | "secondary";
  className?: string;
};

export function AddBankButton({ trip, variant = "default", className }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" variant={variant} className={className} onClick={() => setOpen(true)}>
        <Plus /> Add bank
      </Button>
      <ResponsiveDialog open={open} onOpenChange={setOpen} title={trip ? `Add bank to ${trip.name}` : "Add bank"}>
        <BankForm tripId={trip?.id} onDone={() => setOpen(false)} />
      </ResponsiveDialog>
    </>
  );
}
