type Props = {
  spent: number;
  limit: number;
  /** How far through the month today is, from 0 to 1. */
  elapsed?: number | null;
  size?: "md" | "sm";
};

const percent = (share: number) => `${share * 100}%`;
// Shifted by its own share, so it never runs past either end.
const at = (share: number) => ({ left: percent(share), transform: `translateX(-${percent(share)})` });

/**
 * What was spent against a limit. Past the limit, the whole bar is what was spent and a gap marks where
 * the limit was, so a little over and far over look different. The words beside it say the same.
 */
export function Meter({ spent, limit, elapsed = null, size = "md" }: Props) {
  const over = spent > limit;
  // Going over by next to nothing still has to show.
  const share = over ? Math.min(limit / spent, 0.985) : spent / limit;
  const mark = over ? { share, label: "Limit" } : elapsed === null ? null : { share: elapsed, label: "Today" };
  const big = size === "md";
  return (
    <span data-slot="meter" className="relative block" aria-hidden>
      <span
        className={`flex gap-0.5 overflow-hidden ${big ? "h-2 rounded-[4px]" : "h-1.5 rounded-[3px]"} ${over ? "" : "bg-secondary"}`}
      >
        <span
          data-slot="within"
          className={`bg-primary ${over ? "" : "rounded-r-[4px]"} ${spent > 0 ? "min-w-[3px]" : ""}`}
          style={{ width: over ? `calc(${percent(share)} - 1px)` : percent(share) }}
        />
        {over && <span data-slot="over" className="flex-1 bg-over" />}
      </span>
      {mark && (
        <span
          className={`absolute w-0.5 bg-foreground shadow-[0_0_0_2px_var(--background)] ${big ? "-top-1 h-4" : "-top-[3px] h-3"}`}
          style={over ? { left: `calc(${percent(share)} - 1px)` } : at(mark.share)}
        />
      )}
      {mark && big && (
        <span className="mt-1.5 flex text-xs leading-4 text-muted-foreground">
          <span className="relative" style={at(mark.share)}>
            {mark.label}
          </span>
        </span>
      )}
    </span>
  );
}
