"use client";

import { ChevronDown } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  items: ReactNode[];
  /** How many show at first. */
  first: number;
  label: string;
  /** Folds on narrow screens only. */
  narrow?: boolean;
};

/** A list that starts short and opens in place. */
export function Fold({ items, first, label, narrow = false }: Props) {
  const [open, setOpen] = useState(false);
  const rest = useRef<HTMLUListElement>(null);

  function show() {
    flushSync(() => setOpen(true));
    // The button is gone now, so focus goes on to what it opened.
    rest.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
  }

  return (
    <>
      <ul>{items.slice(0, first)}</ul>
      {items.length > first && (
        <>
          <ul ref={rest} className={cn(!open && (narrow ? "max-lg:hidden" : "hidden"))}>
            {items.slice(first)}
          </ul>
          {!open && (
            <Button variant="ghost" size="row" className={cn("justify-between border-t", narrow && "lg:hidden")} onClick={show}>
              {label} <ChevronDown className="text-muted-foreground" />
            </Button>
          )}
        </>
      )}
    </>
  );
}
