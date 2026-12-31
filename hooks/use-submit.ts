"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { ActionResult } from "@/app/actions";
import { attempt } from "@/lib/attempt";

/**
 * Submits a form to a server action. Unlike `<form action>`, which clears every field even
 * when the server rejects the input, this leaves the fields alone unless `onSuccess` resets them.
 */
export function useSubmit(
  action: (form: FormData) => Promise<ActionResult>,
  onSuccess?: (form: HTMLFormElement) => void,
) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  // Lets the server see that a second try is the same entry, if the first was saved after all.
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("requestId", requestId);
    startTransition(async () => {
      const result = await attempt(() => action(data));
      setError(result.error);
      if (result.error) return;
      setRequestId(crypto.randomUUID());
      onSuccess?.(form);
    });
  }

  return { error, pending, onSubmit };
}
