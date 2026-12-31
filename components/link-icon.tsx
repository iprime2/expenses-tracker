"use client";

import { LoaderCircle } from "lucide-react";
import { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

/** Goes inside a link. Its icon spins from the tap until the new page is there. */
export function LinkIcon({ children }: { children?: ReactNode }) {
  const { pending } = useLinkStatus();
  return pending ? <LoaderCircle className="animate-spin" aria-hidden /> : children;
}
