import { ChevronRight, Luggage } from "lucide-react";
import Link from "next/link";
import { TypeBadge } from "@/components/badges";
import { line, LineTop } from "@/components/line";
import { getMoney } from "@/lib/currency";
import type { LinkedTrip } from "@/lib/data";

/** A whole trip as one line of the main tracker. Opens the trip, where the details are. */
export async function LinkedTripRow({ trip }: { trip: LinkedTrip }) {
  const money = await getMoney();
  return (
    <li className="bleed border-t px-0">
      <Link href={`/trips/${trip.slug}`} className={line}>
        <LineTop name={trip.name} amount={money(trip.amount)} />
        <span className="mt-[5px] flex items-center gap-1.5 text-sm text-muted-foreground">
          <TypeBadge type={trip.type} />
          <Luggage className="ml-1 size-3.5 shrink-0" aria-hidden />
          <span className="truncate">
            Trip with {trip.expenseCount} {trip.expenseCount === 1 ? "expense" : "expenses"}
          </span>
          <ChevronRight className="ml-auto size-4.5 shrink-0" aria-hidden />
        </span>
      </Link>
    </li>
  );
}
