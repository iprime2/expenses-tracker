import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions";
import { PinForm } from "@/components/pin-form";
import { getUser, isUnlocked } from "@/lib/session";

export const metadata: Metadata = { title: "PIN · Expense Tracker" };

export default async function PinPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (await isUnlocked(user)) redirect("/");

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4">
      <h1 className="text-2xl font-semibold">{user.hasPin ? "Enter your PIN" : "Set a PIN"}</h1>
      <p className="mt-2 text-muted">
        {user.hasPin
          ? `Signed in as ${user.login}.`
          : "Choose 4 digits. You'll enter them each time you open the app."}
      </p>
      <PinForm isNew={!user.hasPin} />
      <form action={signOut} className="mt-2 text-center">
        <button className="btn-quiet">Use a different account</button>
      </form>
    </main>
  );
}
