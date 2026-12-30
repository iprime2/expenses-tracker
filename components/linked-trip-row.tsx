import { ChevronRight, Luggage } from "lucide-react";
import Link from "next/link";
import { getMoney } from "@/lib/currency";
import type { LinkedTrip } from "@/lib/data";

/** A whole trip as one line of the main tracker. Opens the trip, where the details are. */
export async function LinkedTripRow({ trip }: { trip: LinkedTrip }) {
  const money = await getMoney();
  return (
    <li>
      <Link
        href={`/trips/${trip.slug}`}
        className="flex items-center gap-3 rounded-md py-2 transition-colors outline-none hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
          <Luggage className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{trip.name}</span>
          <span className="relative flex gap-3 text-sm text-muted-foreground">
            <span className="shrink-0 max-sm:sr-only">{trip.type}</span>
            <span className="truncate text-primary">
              Trip with {trip.expenseCount} {trip.expenseCount === 1 ? "expense" : "expenses"}
            </span>
          </span>
        </span>
        <span className="shrink-0 font-medium tabular-nums">{money(trip.amount)}</span>
        <span className="grid size-10 shrink-0 place-items-center text-muted-foreground">
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </Link>
    </li>
  );
}
