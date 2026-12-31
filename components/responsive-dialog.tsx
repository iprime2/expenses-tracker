"use client";

import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useReturnFocus } from "@/hooks/use-return-focus";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
};

/** A dialog on wide screens and a drawer within thumb reach on phones. */
export function ResponsiveDialog({ open, onOpenChange, title, description, children }: Props) {
  const wide = useMediaQuery("(min-width: 768px)");
  const returnFocus = useReturnFocus(open);
  // Once something is typed, a stray tap outside no longer throws it away.
  const typed = useRef(false);

  const content = {
    onCloseAutoFocus: (event: Event) => {
      typed.current = false;
      returnFocus(event);
    },
    onPointerDownOutside: (event: Event) => {
      if (typed.current) event.preventDefault();
    },
    onInput: () => {
      typed.current = true;
    },
    ...(!description && { "aria-describedby": undefined }),
  };

  if (wide) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto bg-card sm:max-w-md" {...content}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children}
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="bg-card data-[vaul-drawer-direction=bottom]:max-h-[94dvh]" {...content}>
        <DrawerHeader className="relative px-14 pb-2">
          <DrawerTitle>{title}</DrawerTitle>
          {description && <DrawerDescription>{description}</DrawerDescription>}
          <DrawerClose asChild>
            <Button variant="ghost" size="icon-lg" aria-label="Close" className="absolute top-1 right-2 text-muted-foreground">
              <X />
            </Button>
          </DrawerClose>
        </DrawerHeader>
        <div className="overflow-x-hidden overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}
