import { ChevronRight, Luggage } from "lucide-react";
import Link from "next/link";
import { AddBankButton } from "@/components/add-bank-button";
import { BankBadge } from "@/components/badges";
import { Button } from "@/components/ui/button";
import { getMoney } from "@/lib/currency";
import type { Bank, Trip } from "@/lib/data";
import { rangeLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";

const left = (banks: Bank[]) => banks.reduce((sum, bank) => sum + bank.remaining, 0);

/** What a tracker's banks hold today. `href` is where they can be changed. */
export async function MoneyLeft({ banks, href = "/banks" }: { banks: Bank[]; href?: string }) {
  const money = await getMoney();
  return (
    <section aria-labelledby="money-left" className="rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between gap-4">
        <h2 id="money-left" className="text-lg font-semibold">
          Money left
        </h2>
        {banks.length > 0 && (
          <Button asChild variant="link" className="px-0">
            <Link href={href}>Manage banks</Link>
          </Button>
        )}
      </div>
      {banks.length === 0 ? (
        <div className="mt-3">
          <AddBankButton variant="secondary" />
        </div>
      ) : (
        <>
          <p className={cn("text-3xl font-semibold tabular-nums", left(banks) < 0 && "text-destructive")}>
            {money(left(banks))}
          </p>
          <ul className="mt-3 divide-y border-t">
            {banks.map((bank) => (
              <li key={bank.id} className="flex items-center justify-between gap-4 py-2.5 last:pb-0">
                <BankBadge name={bank.name} color={bank.color} />
                <span className={cn("shrink-0 tabular-nums", bank.remaining < 0 && "text-destructive")}>
                  {money(bank.remaining)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** A trip the main total leaves out, so its spending isn't forgotten. */
export async function TripCard({ trip, banks }: { trip: Trip; banks: Bank[] }) {
  const money = await getMoney();
  return (
    <Link
      href={`/trips/${trip.slug}`}
      className="flex items-center gap-4 rounded-lg border bg-card p-4 transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
        <Luggage className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-lg font-semibold">{trip.name}</span>
        <span className="block text-sm text-muted-foreground">{rangeLabel(trip.firstDate!, trip.lastDate!)}</span>
        <span className="mt-2 flex flex-wrap gap-x-5 gap-y-1 tabular-nums">
          <span>
            {money(trip.total)} <span className="text-sm text-muted-foreground">spent</span>
          </span>
          {banks.length > 0 && (
            <span>
              {money(left(banks))} <span className="text-sm text-muted-foreground">left</span>
            </span>
          )}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
