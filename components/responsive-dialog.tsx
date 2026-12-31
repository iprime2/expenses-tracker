"use client";

import { X } from "lucide-react";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useReturnFocus } from "@/hooks/use-return-focus";
import { cn } from "@/lib/utils";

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
    // The drawer follows the keyboard itself: vaul measures while the drawer is still sliding in, which on an
    // iPhone squashed it to a strip.
    <Drawer open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <DrawerContent
        className="bg-card outline-none"
        // Only asked for when no field takes focus, as in Edit on a phone. Without it, focus would stay behind the sheet.
        onOpenAutoFocus={(event) => (event.currentTarget as HTMLElement).focus({ preventScroll: true })}
        {...content}
      >
        <DrawerHeader className="gap-0 py-0 pr-1 pl-4">
          <div className="flex h-11 items-center gap-0.5">
            <DrawerTitle className="min-w-0 flex-1 truncate text-[17px]">{title}</DrawerTitle>
            <DrawerClose asChild>
              <Button variant="ghost" size="icon-lg" aria-label="Close" className="size-11 text-muted-foreground">
                <X className="size-5.5" />
              </Button>
            </DrawerClose>
          </div>
          {description && <DrawerDescription className="pr-3 pb-3">{description}</DrawerDescription>}
        </DrawerHeader>
        {children}
      </DrawerContent>
    </Drawer>
  );
}

/** A text field, date or select in a sheet. */
export const sheetField = "h-12 text-base md:h-11 md:text-base";

/**
 * The part of a sheet that scrolls when there isn't room for all of it. A form around it and its
 * SheetFooter is `contents`, so that the sheet itself lays the two out.
 */
export function SheetBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-body"
      // Scrolling the form never drags the drawer shut. The top of the drawer still does.
      data-vaul-no-drag
      className={cn(
        "max-md:min-h-0 max-md:flex-1 max-md:overflow-x-hidden max-md:overflow-y-auto max-md:overscroll-contain max-md:px-4",
        className,
      )}
      {...props}
    />
  );
}

/** The sheet's main action, always in view under the body. */
export function SheetFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      data-vaul-no-drag
      className={cn(
        "flex shrink-0 gap-2 *:data-[slot=button]:last:flex-1 max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        className,
      )}
      {...props}
    />
  );
}
