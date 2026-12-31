"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useState, useTransition } from "react";
import { submitPin } from "@/app/actions";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { attempt } from "@/lib/attempt";

/** Submits on the fourth digit. A new PIN is asked for twice. */
export function PinForm({ isNew }: { isNew: boolean }) {
  const [value, setValue] = useState("");
  const [firstEntry, setFirstEntry] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function onComplete(pin: string) {
    if (isNew && firstEntry === undefined) {
      setFirstEntry(pin);
      setValue("");
      setError(undefined);
      return;
    }
    const form = new FormData();
    form.set("pin", firstEntry ?? pin);
    form.set("confirm", pin);
    startTransition(async () => {
      const result = await attempt(() => submitPin(form));
      if (!result.error) return;
      setError(result.error);
      setFirstEntry(undefined);
      setValue("");
    });
  }

  const label = !isNew ? "PIN" : firstEntry === undefined ? "New PIN" : "Repeat the PIN";
  return (
    <div className="mt-8">
      <label htmlFor="pin" className="mb-2 block font-medium">
        {label}
      </label>
      <InputOTP
        id="pin"
        value={value}
        onChange={setValue}
        onComplete={onComplete}
        maxLength={4}
        pattern={REGEXP_ONLY_DIGITS}
        inputMode="numeric"
        autoComplete="off"
        readOnly={pending}
        aria-invalid={error ? true : undefined}
        aria-describedby="pin-status"
        autoFocus
      >
        <InputOTPGroup className="gap-3">
          {[0, 1, 2, 3].map((i) => (
            <InputOTPSlot key={i} index={i} masked className="size-14 rounded-md border text-2xl first:rounded-md last:rounded-md" />
          ))}
        </InputOTPGroup>
      </InputOTP>
      <p id="pin-status" role="status" className={`mt-3 min-h-6 ${error ? "text-destructive" : "text-muted-foreground"}`}>
        {pending ? "Checking…" : error}
      </p>
    </div>
  );
}
