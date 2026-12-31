import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const pageTitle = "text-[22px] leading-7 font-semibold";

type Props = { title?: string; className?: string; children?: ReactNode };

/** The first row of a page. On phones it leaves room at the right for the controls the layout keeps there. */
export function PageHeader({ title, className, children }: Props) {
  return (
    <div className={cn("flex h-13 items-center justify-between gap-4 max-md:pr-44 max-[359px]:pr-[162px] md:mb-5 md:h-auto md:min-h-10", className)}>
      {title && <h1 className={pageTitle}>{title}</h1>}
      {children}
    </div>
  );
}
