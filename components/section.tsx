import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LinkIcon } from "@/components/link-icon";
import { Button } from "@/components/ui/button";

/** The heading of a list, with a figure or a quiet action at its right. */
export function SectionHeading({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 pb-1.5">
      <h2 id={id} className="scroll-mt-4 text-[17px] leading-6 font-semibold">
        {title}
      </h2>
      {children}
    </div>
  );
}

/** The last row of a list, which goes to the page with the rest. */
export function NavRow({ href, note, children }: { href: string; note?: string; children: ReactNode }) {
  return (
    <Button asChild variant="ghost" size="row" className="border-t">
      <Link href={href}>
        <span className="mr-auto">{children}</span>
        {note && <span className="font-normal text-muted-foreground">{note}</span>}
        <span className="text-muted-foreground">
          <LinkIcon>
            <ChevronRight aria-hidden />
          </LinkIcon>
        </span>
      </Link>
    </Button>
  );
}
