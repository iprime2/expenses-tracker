"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { BankForm } from "@/components/bank-form";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";

export function AddBankButton({ variant = "default" }: { variant?: "default" | "secondary" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" variant={variant} onClick={() => setOpen(true)}>
        <Plus /> Add bank
      </Button>
      <ResponsiveDialog open={open} onOpenChange={setOpen} title="Add bank">
        <BankForm onDone={() => setOpen(false)} />
      </ResponsiveDialog>
    </>
  );
}
