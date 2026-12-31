import type { Metadata } from "next";
import { DefaultCurrency } from "@/components/default-currency";
import { requireUnlockedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUnlockedUser();
  return (
    <>
      <h1 className="mb-6 text-xl font-semibold">Settings</h1>
      <DefaultCurrency currency={user.defaultCurrency} />
    </>
  );
}
