import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="lg:w-[calc((100%-3rem)*7/12)]">
      <PageHeader>
        <Skeleton className="h-6 w-36" />
      </PageHeader>
      <Skeleton className="mt-1 h-[59px] w-56" />
      <Skeleton className="mt-3.5 h-24" />
      <div className="mt-10 -mx-px grid grid-cols-7 max-[359px]:-mx-[13px]">
        {Array.from({ length: 35 }, (_, i) => (
          <div key={i} className="h-12 p-px md:h-14">
            <Skeleton className="h-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
