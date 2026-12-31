import type { Metadata } from "next";
import { DefaultCurrency } from "@/components/default-currency";
import { PageHeader } from "@/components/page-header";
import { requireUnlockedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUnlockedUser();
  return (
    <>
      <PageHeader title="Settings" />
      <DefaultCurrency currency={user.defaultCurrency} />
    </>
  );
}
