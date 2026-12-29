"use client";

import { useTransition } from "react";
import type { ActionResult } from "@/app/actions";

type Props = { label: string; warning: string; action: () => Promise<ActionResult> };

export function RemoveButton({ label, warning, action }: Props) {
  const [pending, startTransition] = useTransition();

  function onClick() {
    if (!window.confirm(warning)) return;
    startTransition(async () => {
      const result = await action();
      if (result?.error) window.alert(result.error);
    });
  }

  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={pending} className="btn-quiet">
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
        <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.6 9.5h6.8L12 4M6.7 6.8v4M9.3 6.8v4" />
      </svg>
    </button>
  );
}
