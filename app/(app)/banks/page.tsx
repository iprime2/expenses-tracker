import type { Metadata } from "next";
import { AddBankButton } from "@/components/add-bank-button";
import { BankCard } from "@/components/bank-card";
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
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Banks</h1>
        {banks.length > 0 && <AddBankButton />}
      </div>
      {banks.length === 0 ? (
        <StartHere />
      ) : (
        <>
          <p>
            <span className="figure">{money(sum("remaining"))}</span>{" "}
            <span className="text-muted-foreground">remaining</span>
          </p>
          <p className="mt-2 mb-6 text-muted-foreground">
            {money(sum("spent"))} spent across {banks.length === 1 ? "1 bank" : `${banks.length} banks`}, all time.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {banks.map((bank) => (
              <BankCard key={bank.id} bank={bank} banks={banks} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
