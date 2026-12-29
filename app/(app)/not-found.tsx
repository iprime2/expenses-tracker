import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-xl font-semibold">This page doesn&rsquo;t exist</h1>
      <p className="mt-2 mb-6 text-muted-foreground">It may have been removed.</p>
      <Button asChild>
        <Link href="/">Go to overview</Link>
      </Button>
    </div>
  );
}
