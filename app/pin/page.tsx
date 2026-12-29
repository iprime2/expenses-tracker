import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions";
import { Gate } from "@/components/gate";
import { PinForm } from "@/components/pin-form";
import { Button } from "@/components/ui/button";
import { getUser, isUnlocked } from "@/lib/session";

export const metadata: Metadata = { title: "PIN" };

export default async function PinPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (await isUnlocked(user)) redirect("/");

  return (
    <Gate
      title={user.hasPin ? "Enter your PIN" : "Set a PIN"}
      description={
        user.hasPin ? `Signed in as ${user.login}.` : "Choose 4 digits. You'll enter them each time you open the app."
      }
    >
      <PinForm isNew={!user.hasPin} />
      <form action={signOut} className="mt-8">
        <Button variant="link" className="px-0 text-muted-foreground">
          Use a different account
        </Button>
      </form>
    </Gate>
  );
}
