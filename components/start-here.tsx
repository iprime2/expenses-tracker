import { Landmark } from "lucide-react";
import { AddBankButton } from "@/components/add-bank-button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

/** Shown while a tracker has no bank to spend from. */
export function StartHere({ trip }: { trip?: { id: number; name: string } }) {
  return (
    <Empty className="rounded-xl border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Landmark />
        </EmptyMedia>
        <EmptyTitle>{trip ? "Add a bank for this trip" : "Add your first bank"}</EmptyTitle>
        <EmptyDescription>
          {trip
            ? `Enter the money you set aside for ${trip.name}. It stays separate from your main banks.`
            : "Enter what’s in it today. Each expense you add comes off that balance."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <AddBankButton trip={trip} />
      </EmptyContent>
    </Empty>
  );
}
