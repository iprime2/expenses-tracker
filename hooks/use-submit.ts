"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { ActionResult } from "@/app/actions";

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

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const result = await action(data);
      setError(result?.error);
      if (!result?.error) onSuccess?.(form);
    });
  }

  return { error, pending, onSubmit };
}
