/** A line of an expense list, all of which is one thing to press. */
export const line =
  "block w-full min-w-0 flex-1 px-4 py-[9px] text-left transition-colors duration-[80ms] outline-none hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-accent";

export function LineTop({ name, amount }: { name: string; amount: string }) {
  return (
    <span className="flex items-baseline justify-between gap-4">
      <span className="line-clamp-2 leading-[22px] font-medium wrap-anywhere">{name}</span>
      <span data-slot="amount" className="shrink-0 font-medium text-spent tabular-nums">
        {amount}
      </span>
    </span>
  );
}
