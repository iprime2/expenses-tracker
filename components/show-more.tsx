import Link from "next/link";
import { LinkIcon } from "@/components/link-icon";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE } from "@/lib/validation";

type Props = { path: string; params: Record<string, string | string[] | undefined>; shown: number; count: number };

export function ShowMore({ path, params, shown, count }: Props) {
  if (shown >= count) return null;
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (typeof value === "string") next.set(key, value);
  next.set("limit", String(shown + PAGE_SIZE));
  return (
    <div className="mt-4 flex items-center justify-between gap-4">
      <p className="text-sm text-muted-foreground">
        Showing {shown} of {count}
      </p>
      <Button asChild variant="secondary">
        <Link href={`${path}?${next}`} scroll={false}>
          <LinkIcon />
          Show more
        </Link>
      </Button>
    </div>
  );
}
