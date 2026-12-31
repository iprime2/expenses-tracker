import { Skeleton } from "@/components/ui/skeleton";

/** The outline of a page with a heading and rows, shown while it loads. */
export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-7 w-32" />
      <div className="mt-6 max-w-4xl space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-14" />
        ))}
      </div>
    </div>
  );
}
