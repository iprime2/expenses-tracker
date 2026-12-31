"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/app/actions";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useReturnFocus } from "@/hooks/use-return-focus";
import { attempt } from "@/lib/attempt";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  doneMessage: string;
  action: () => Promise<ActionResult>;
  /** Only when it worked. */
  onDone?: () => void;
};

export function ConfirmDialog(props: Props) {
  const { open, onOpenChange, title, description, confirmLabel, doneMessage, action, onDone } = props;
  const [pending, startTransition] = useTransition();
  const returnFocus = useReturnFocus(open);

  function confirm() {
    startTransition(async () => {
      const result = await attempt(action);
      if (result.error) toast.error(result.error);
      else toast.success(doneMessage);
      onOpenChange(false);
      if (!result.error) onDone?.();
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialogContent
        // At the bottom on a phone, by the thumb and the button that opened it.
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto bg-card max-md:top-auto max-md:bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-md:translate-y-0"
        onCloseAutoFocus={returnFocus}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">{title}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            onClick={confirm}
            disabled={pending}
            className="bg-destructive text-primary-foreground hover:bg-destructive/90 dark:bg-destructive"
          >
            {pending ? "Working…" : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
