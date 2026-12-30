import type { Metadata } from "next";
import Link from "next/link";
import { AddTripButton } from "@/components/trip-actions";
import { getMoney } from "@/lib/currency";
import { getTrips } from "@/lib/data";
import { rangeLabel } from "@/lib/dates";
import { requireUnlockedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Trips" };

export default async function TripsPage() {
  const user = await requireUnlockedUser();
  const money = await getMoney();
  const trips = await getTrips(user.id);

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Trips</h1>
        <AddTripButton />
      </div>
      {trips.length === 0 ? (
        <p className="rounded-lg border p-6 text-muted-foreground">
          Each trip is its own tracker, separate from the main one. Link it to show its total there.
        </p>
      ) : (
        <ul className="divide-y border-y">
          {trips.map((trip) => (
            <li key={trip.id}>
              <Link
                href={`/trips/${trip.slug}`}
                className="-mx-2 flex items-center justify-between gap-4 rounded-md px-2 py-4 transition-colors outline-none hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="min-w-0">
                  <span className="block truncate text-lg font-medium">{trip.name}</span>
                  <span className="block text-sm text-muted-foreground">
                    {trip.firstDate && trip.lastDate ? rangeLabel(trip.firstDate, trip.lastDate) : "No expenses yet"}
                    {trip.link && ", linked to the main tracker"}
                  </span>
                </span>
                <span className="shrink-0 text-lg font-medium tabular-nums">{money(trip.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
