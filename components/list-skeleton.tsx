import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";

/** The outline of a page with a heading and rows, shown while it loads. */
export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading">
      <PageHeader>
        <Skeleton className="h-6 w-28" />
      </PageHeader>
      <div className="max-w-4xl space-y-3 pt-1">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-14" />
        ))}
      </div>
    </div>
  );
}
