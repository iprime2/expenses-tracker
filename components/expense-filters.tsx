"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { EXPENSE_TYPES } from "@/lib/constants";

type Props = {
  banks: { id: number; name: string }[];
  bankId: number | null;
  type: string | null;
};

export function ExpenseFilters({ banks, bankId, type }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function apply(next: { bank: string; type: string }) {
    const params = new URLSearchParams(Object.entries(next).filter(([, value]) => value));
    startTransition(() => router.replace(`${pathname}?${params}`, { scroll: false }));
  }

  const current = { bank: bankId ? String(bankId) : "", type: type ?? "" };
  return (
    <div className="flex gap-2" aria-busy={pending}>
      <select
        aria-label="Filter by bank"
        className="field"
        value={current.bank}
        onChange={(e) => apply({ ...current, bank: e.target.value })}
      >
        <option value="">All banks</option>
        {banks.map((bank) => (
          <option key={bank.id} value={bank.id}>
            {bank.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by type"
        className="field"
        value={current.type}
        onChange={(e) => apply({ ...current, type: e.target.value })}
      >
        <option value="">All types</option>
        {EXPENSE_TYPES.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
    </div>
  );
}
