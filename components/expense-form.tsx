"use client";

import { Trash2 } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { addExpense, updateExpense } from "@/app/actions";
import { AmountField } from "@/components/amount-field";
import { BankIcon } from "@/components/badges";
import { DeleteExpense } from "@/components/delete-expense";
import { SheetBody, SheetFooter } from "@/components/responsive-dialog";
import { TypeIcon } from "@/components/type-icon";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useSubmit } from "@/hooks/use-submit";
import { EXPENSE_TYPES, type Currency } from "@/lib/constants";
import type { Expense, PastName } from "@/lib/data";
import { formatMoney, shorten, todayInNepal, toNPR } from "@/lib/format";
import { bankColor, typeColor } from "@/lib/tones";
import { cn } from "@/lib/utils";

type Option = { id: number; name: string; color: number };
type Props = {
  /** Banks of the tracker the expense belongs to. */
  banks: Option[];
  /** That tracker's trip, or null for the main one. */
  tripId: number | null;
  /** Suggested while typing what it was for. */
  names: PastName[];
  expense?: Expense;
  /** For a new expense. Today if left out. */
  date?: string;
  onDone: () => void;
};

// Each tracker has its own banks, so each remembers its own.
const lastBankKey = (tripId: number | null) => (tripId === null ? "last-bank" : `last-bank-${tripId}`);

function lastBank(banks: Option[], tripId: number | null): number | undefined {
  try {
    const saved = Number(localStorage.getItem(lastBankKey(tripId)));
    return banks.find((b) => b.id === saved)?.id;
  } catch {
    return undefined; // Storage can be blocked. The first bank is a fine default.
  }
}

// Written on the row's own rule, which shows the focus instead of the field.
const control =
  "h-full min-w-0 rounded-none border-0 bg-transparent px-0 py-0 text-base shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent dark:hover:bg-transparent";

/** One ruled line of the slip: what it is, then what was filled in. */
function Line({ field, label, icon, children }: { field: string; label: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex h-[45px] items-center border-b border-input transition-colors duration-[80ms] focus-within:border-ring focus-within:shadow-[0_2px_0_-1px_var(--ring)] active:bg-accent has-[:user-invalid]:border-destructive! has-[:user-invalid]:shadow-[0_2px_0_-1px_var(--destructive)]!">
      <label htmlFor={field} className="flex h-full w-21 shrink-0 items-center text-[15px] text-muted-foreground max-[359px]:w-19">
        {label}
      </label>
      {/* The icon lies over the select, so tapping it opens the list too. */}
      <div className="relative h-full min-w-0 flex-1 [&_[data-slot=native-select-icon]]:right-0.5 [&_[data-slot=native-select-icon]]:size-4.5 [&_[data-slot=native-select-wrapper]]:h-full">
        {children}
        {icon}
      </div>
    </div>
  );
}

const lineIcon = "pointer-events-none absolute top-1/2 left-0 size-4.5 -translate-y-1/2";

// Only ever rendered in the browser, inside an open dialog.
export function ExpenseForm({ banks, tripId, names, expense, date, onDone }: Props) {
  const [bankId, setBankId] = useState(() => expense?.bankId ?? lastBank(banks, tripId) ?? banks[0]?.id);
  const bank = banks.find(({ id }) => id === bankId);
  const [type, setType] = useState(expense?.type ?? "");
  // A type the user picked is never changed for them.
  const pickedType = useRef(Boolean(expense));
  // For adding several in a row. Each round starts the amount and name again.
  const another = useRef(false);
  const [round, setRound] = useState(0);
  const [startIn, setStartIn] = useState<Currency>();
  const [deleting, setDeleting] = useState(false);
  // Editing starts with a look at what is there, not with the keyboard over it.
  const touch = useMediaQuery("(pointer: coarse)");

  function suggestType(name: string) {
    if (pickedType.current) return;
    const typed = name.trim().toLowerCase();
    setType(names.find((past) => past.name.toLowerCase() === typed)?.type ?? "");
  }

  const { error, pending, onSubmit } = useSubmit(
    expense ? updateExpense.bind(null, expense.id) : addExpense,
    (form) => {
      const data = new FormData(form);
      const currency = data.get("currency") as Currency;
      try {
        localStorage.setItem(lastBankKey(tripId), String(data.get("bankId")));
      } catch {}
      toast.success(
        expense
          ? "Expense saved"
          : `Added ${shorten(String(data.get("name")))}, ${formatMoney(toNPR(Number(data.get("amount")), currency), currency).replace(" ", "\u00a0")}`,
      );
      if (!another.current) return onDone();
      setRound(round + 1);
      setStartIn(currency);
      setType("");
      pickedType.current = false;
    },
  );

  return (
    <>
      <form onSubmit={onSubmit} className="contents">
        <SheetBody>
          <AmountField
            key={`amount-${round}`}
            name="amount"
            label="Amount"
            hideLabel
            initial={expense && { npr: expense.amount, currency: expense.currency }}
            startIn={startIn}
            min="0.01"
            autoFocus={!expense || !touch}
          />
          <Line field="name" label="What for">
            <Input
              key={`name-${round}`}
              id="name"
              name="name"
              defaultValue={expense?.name}
              placeholder="Momo, taxi, rent"
              required
              maxLength={120}
              autoComplete="off"
              enterKeyHint="next"
              list="past-names"
              onChange={(event) => suggestType(event.target.value)}
              // Chrome's arrow would make it look like a dropdown. Suggestions show while typing.
              className={cn(control, "[&::-webkit-calendar-picker-indicator]:hidden!")}
            />
            <datalist id="past-names">
              {names.map(({ name }) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </Line>
          <Line
            field="type"
            label="Type"
            icon={
              type && (
                <span style={{ color: typeColor(type) }}>
                  <TypeIcon type={type} className={lineIcon} />
                </span>
              )
            }
          >
            {/* Starts empty so a quick save can't file everything under the first type. A name used before
                fills in the type it had. */}
            <NativeSelect
              id="type"
              name="type"
              value={type}
              onChange={(event) => {
                pickedType.current = true;
                setType(event.target.value);
              }}
              required
              className={cn(control, "pr-7 invalid:text-muted-foreground", type && "pl-6.5")}
            >
              <NativeSelectOption value="" disabled>
                Choose a type
              </NativeSelectOption>
              {EXPENSE_TYPES.map((option) => (
                <NativeSelectOption key={option} value={option}>
                  {option}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Line>
          <Line
            field="bankId"
            label="Bank"
            icon={
              bank && (
                <span style={{ color: bankColor(bank.color) }}>
                  <BankIcon name={bank.name} className={lineIcon} />
                </span>
              )
            }
          >
            <NativeSelect
              id="bankId"
              name="bankId"
              value={bankId}
              onChange={(event) => setBankId(Number(event.target.value))}
              required
              className={cn(control, "pr-7 pl-6.5")}
            >
              {banks.map((option) => (
                <NativeSelectOption key={option.id} value={option.id}>
                  {option.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Line>
          <Line field="date" label="Date">
            <Input
              id="date"
              name="date"
              type="date"
              defaultValue={expense?.date ?? date ?? todayInNepal()}
              required
              className={control}
            />
          </Line>
          {expense && (
            <Button type="button" variant="ghost" size="row" className="text-destructive" onClick={() => setDeleting(true)}>
              <Trash2 /> Delete expense
            </Button>
          )}
          {error && <FieldError className="pt-3">{error}</FieldError>}
        </SheetBody>
        <SheetFooter>
          {!expense && (
            <Button
              // Not a submit button: Enter uses a form's first one, and should add the expense and close.
              type="button"
              variant="secondary"
              size="sheet"
              className="text-[15px] font-medium max-[359px]:px-2.5 max-[359px]:text-sm"
              disabled={pending}
              onClick={(event) => {
                another.current = true;
                event.currentTarget.form!.requestSubmit();
              }}
            >
              Save and add another
            </Button>
          )}
          <Button
            size="sheet"
            className="max-[359px]:px-2.5 max-[359px]:text-base"
            disabled={pending}
            onClick={() => (another.current = false)}
          >
            {pending ? "Saving…" : expense ? "Save expense" : "Add expense"}
          </Button>
        </SheetFooter>
      </form>
      {expense && <DeleteExpense expense={expense} open={deleting} onOpenChange={setDeleting} onDone={onDone} />}
    </>
  );
}
