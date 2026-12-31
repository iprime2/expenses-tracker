"use client";

import { createContext, use, type ReactNode } from "react";
import { useJustChanged } from "@/hooks/use-just-changed";

const NewLinesContext = createContext<string[]>([]);

export const useIsNew = (id: number) => use(NewLinesContext).includes(String(id));

/** Lights up expenses that were not in the list a moment ago. Give it a key for what is listed, so filters don't. */
export function NewLines({ ids, children }: { ids: number[]; children: ReactNode }) {
  const added = useJustChanged(Object.fromEntries(ids.map((id) => [id, 1])), 700);
  return <NewLinesContext value={added}>{children}</NewLinesContext>;
}
