"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto max-w-sm px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">This page couldn&rsquo;t load</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Check your connection, then try again.</p>
      <Button size="lg" onClick={retry}>
        Try again
      </Button>
    </main>
  );
}
