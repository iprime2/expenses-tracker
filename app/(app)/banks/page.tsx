import type { Metadata } from "next";
import { AddBankButton } from "@/components/add-bank-button";
import { Balance, BalanceState } from "@/components/balances";
import { BankCard } from "@/components/bank-card";
import { PageHeader } from "@/components/page-header";
import { StartHere } from "@/components/start-here";
import { getMoney } from "@/lib/currency";
import { getBanks } from "@/lib/data";
import { requireUnlockedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Banks" };

export default async function BanksPage() {
  const user = await requireUnlockedUser();
  const money = await getMoney();
  const banks = await getBanks(user.id, null);
  const sum = (key: "spent" | "remaining") => banks.reduce((total, bank) => total + bank[key], 0);

  return (
    <>
      <PageHeader title="Banks">
        {banks.length > 0 && <AddBankButton variant="secondary" className="max-md:hidden" />}
      </PageHeader>
      {banks.length === 0 ? (
        <StartHere />
      ) : (
        <>
          <p className="pt-1">
            <Balance npr={sum("remaining")} className="figure" />{" "}
            <span className="ml-1 text-muted-foreground">
              <BalanceState npr={sum("remaining")} />
            </span>
          </p>
          <p className="mt-1.5 mb-5 text-[15px] leading-5 text-muted-foreground">
            {money(sum("spent"))} spent across {banks.length === 1 ? "1 bank" : `${banks.length} banks`}, all time.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {banks.map((bank) => (
              <BankCard key={bank.id} bank={bank} banks={banks} />
            ))}
          </div>
          {/* Rarely needed, so on a phone it waits at the end, away from the button for expenses. */}
          <AddBankButton variant="secondary" className="mt-4 h-12 w-full text-base md:hidden" />
        </>
      )}
    </>
  );
}
