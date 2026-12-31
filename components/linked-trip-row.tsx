import { ChevronRight, Luggage } from "lucide-react";
import Link from "next/link";
import { TypeBadge } from "@/components/badges";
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
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate font-medium">{trip.name}</span>
            <span className="shrink-0 font-medium tabular-nums">{money(trip.amount)}</span>
          </span>
          <span className="mt-1 flex items-center gap-1.5 text-sm">
            <TypeBadge type={trip.type} />
            <span className="flex min-w-0 items-center gap-1 px-1 text-primary">
              <Luggage className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">
                Trip with {trip.expenseCount} {trip.expenseCount === 1 ? "expense" : "expenses"}
              </span>
            </span>
          </span>
        </span>
        <span className="grid size-10 shrink-0 place-items-center text-muted-foreground">
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </Link>
    </li>
  );
}
