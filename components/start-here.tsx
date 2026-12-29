import { Landmark } from "lucide-react";
import { AddBankButton } from "@/components/add-bank-button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

/** Shown wherever there is nothing to track yet. */
export function StartHere() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Landmark />
        </EmptyMedia>
        <EmptyTitle>Add your first bank</EmptyTitle>
        <EmptyDescription>
          Enter what&rsquo;s in it today. Each expense you add comes off that balance.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <AddBankButton />
      </EmptyContent>
    </Empty>
  );
}
