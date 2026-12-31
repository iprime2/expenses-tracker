"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { EXPENSE_TYPES } from "@/lib/constants";
import { shortMonthLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Filters } from "@/lib/validation";

type Option = { id: number; name: string };
type Props = {
  filters: Filters;
  banks: Option[];
  months?: string[];
  search?: boolean;
  /** Kept while the other filters change. */
  day?: string | null;
};

export function ExpenseFilters({ filters, banks, months, search = false, day }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const form = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  // Shows the new choice at once, while the page behind it loads.
  const [selected, setSelected] = useOptimistic<Record<string, string>>({
    month: filters.month ?? "",
    bank: String(filters.bankId ?? ""),
    type: filters.type ?? "",
  });

  // Follows the URL when the search is cleared or changed elsewhere.
  const [text, setText] = useState(filters.query ?? "");
  const [lastQuery, setLastQuery] = useState(filters.query);
  if (lastQuery !== filters.query) {
    setLastQuery(filters.query);
    setText(filters.query ?? "");
  }

  function apply() {
    const values: Record<string, string> = {};
    for (const [key, value] of new FormData(form.current!)) values[key] = String(value).trim();
    const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value)).toString();
    startTransition(() => {
      setSelected((current) => ({ ...current, ...values }));
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  }

  const select = (name: string, label: string, all: string, options: [string | number, string][]) => (
    <NativeSelect name={name} aria-label={label} value={selected[name]} onChange={apply} className="h-11 pr-6 pl-2.5 text-base lg:h-10 lg:text-sm">
      <NativeSelectOption value="">{all}</NativeSelectOption>
      {options.map(([v, text]) => (
        <NativeSelectOption key={v} value={v}>
          {text}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );

  return (
    <form
      ref={form}
      role="search"
      aria-label="Filter expenses"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        // On a phone this puts the keyboard away, off the results. Leaving the field applies the search.
        if (window.matchMedia("(pointer: coarse)").matches) (document.activeElement as HTMLElement | null)?.blur();
        else apply();
      }}
      className={cn(
        "grid grid-cols-2 gap-2 transition-opacity lg:flex lg:[&_[data-slot=native-select-wrapper]]:w-40 [&_[data-slot=native-select-icon]]:right-1.5",
        // All three on one line, or the last on a line of its own if that is too narrow.
        months && "min-[360px]:grid-cols-3 max-[359px]:[&>[data-slot=native-select-wrapper]:last-child]:col-span-2",
        pending && "opacity-60",
      )}
    >
      {day && <input type="hidden" name="day" value={day} />}
      {search && (
        <div className="relative col-span-full lg:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            name="q"
            type="search"
            enterKeyHint="search"
            aria-label="Search by name"
            placeholder="Search by name"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onBlur={() => text.trim() !== (filters.query ?? "") && apply()}
            className="h-11 pl-9.5 text-base lg:h-10 lg:text-sm"
          />
        </div>
      )}
      {months && select("month", "Filter by month", "All months", months.map((m) => [m, shortMonthLabel(m)]))}
      {select("type", "Filter by type", "All types", EXPENSE_TYPES.map((t) => [t, t]))}
      {select("bank", "Filter by bank", "All banks", banks.map((b) => [b.id, b.name]))}
    </form>
  );
}
