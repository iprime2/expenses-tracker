import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-14 w-64" />
      <div className="grid grid-cols-7 gap-1 pt-4 lg:w-1/2">
        {Array.from({ length: 35 }, (_, i) => (
          <Skeleton key={i} className="h-14" />
        ))}
      </div>
    </div>
  );
}
