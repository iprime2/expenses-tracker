import { ChevronRight, Luggage } from "lucide-react";
import Link from "next/link";
import { AddBankButton } from "@/components/add-bank-button";
import { BankBadge } from "@/components/badges";
import { Balance } from "@/components/balances";
import { NavRow, SectionHeading } from "@/components/section";
import { getMoney } from "@/lib/currency";
import type { Bank, Trip } from "@/lib/data";
import { rangeLabel } from "@/lib/dates";

const left = (banks: Bank[]) => banks.reduce((sum, bank) => sum + bank.remaining, 0);

type MoneyLeftProps = {
  banks: Bank[];
  /** Where they can be changed. */
  href?: string;
  /** Off where the page already opens with it. */
  total?: boolean;
};

/** What a tracker's banks hold today. */
export function MoneyLeft({ banks, href = "/banks", total = true }: MoneyLeftProps) {
  const shown = banks.length > 6 ? banks.slice(0, 5) : banks;
  const hidden = banks.length - shown.length;
  return (
    <section aria-labelledby="money-left">
      <SectionHeading id="money-left" title="Money left">
        {total && banks.length > 0 && (
          <p className="text-xl leading-6 font-semibold tabular-nums [font-stretch:90%]">
            <Balance npr={left(banks)} />
          </p>
        )}
      </SectionHeading>
      {banks.length === 0 ? (
        <AddBankButton variant="secondary" />
      ) : (
        <>
          <ul>
            {shown.map((bank) => (
              <li key={bank.id} className="bleed flex h-11.5 items-center justify-between gap-4 border-t">
                <BankBadge name={bank.name} color={bank.color} />
                <Balance npr={bank.remaining} className="shrink-0 font-medium tabular-nums" />
              </li>
            ))}
          </ul>
          <NavRow href={href} note={hidden > 0 ? `${hidden} more` : undefined}>
            Manage banks
          </NavRow>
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
      className="flex items-center gap-4 rounded-xl border bg-card py-3.5 pr-3 pl-4 transition-colors duration-[80ms] outline-none hover:bg-accent active:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary">
        <Luggage className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] leading-6 font-semibold">{trip.name}</span>
        <span className="block text-sm text-muted-foreground">{rangeLabel(trip.firstDate!, trip.lastDate!)}</span>
        <span className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 tabular-nums">
          <span>
            {money(trip.total)} <span className="text-sm text-muted-foreground">spent</span>
          </span>
          {banks.length > 0 && (
            <span>
              <Balance npr={left(banks)} /> <span className="text-sm text-muted-foreground">left</span>
            </span>
          )}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
