"use client";

import { useEffect, useState } from "react";

/** Which keys are new or have another value than on the last render, for as long as an animation of it takes. */
export function useJustChanged(values: Record<string, number>, ms: number): string[] {
  const key = JSON.stringify(values);
  const [seen, setSeen] = useState({ key, values });
  const [changed, setChanged] = useState<string[]>([]);
  if (key !== seen.key) {
    setSeen({ key, values });
    setChanged(Object.keys(values).filter((name) => values[name] !== seen.values[name]));
  }
  useEffect(() => {
    if (changed.length === 0) return;
    const timer = setTimeout(() => setChanged([]), ms);
    return () => clearTimeout(timer);
  }, [changed, ms]);
  return changed;
}
