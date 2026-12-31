import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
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
      <PageHeader title="Trips">
        {trips.length > 0 && <AddTripButton variant="secondary" className="max-md:hidden" />}
      </PageHeader>
      {trips.length === 0 ? (
        <div className="rounded-xl border p-6">
          <p className="mb-4 text-muted-foreground">
            Each trip is its own tracker, separate from the main one. Link it to show its total there.
          </p>
          <AddTripButton />
        </div>
      ) : (
        <>
          <ul className="mt-1 md:mt-0">
            {trips.map((trip) => (
              <li key={trip.id} className="bleed border-t px-0 last:border-b">
                <Link
                  href={`/trips/${trip.slug}`}
                  className="flex items-center justify-between gap-4 px-4 py-4 transition-colors duration-[80ms] outline-none hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-accent"
                >
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-lg leading-6 font-medium wrap-anywhere">{trip.name}</span>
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
          <AddTripButton variant="secondary" className="mt-4 h-12 w-full text-base md:hidden" />
        </>
      )}
    </>
  );
}
