"use client";

import { Plus } from "lucide-react";
import { useExpenseDialog } from "@/components/expense-dialog";
import { Button } from "@/components/ui/button";

export function AddExpenseButton({ children = "Add expense" }: { children?: React.ReactNode }) {
  const { add } = useExpenseDialog();
  return (
    <Button size="lg" onClick={() => add()}>
      <Plus /> {children}
    </Button>
  );
}
