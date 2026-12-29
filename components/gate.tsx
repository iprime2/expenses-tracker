import type { ReactNode } from "react";

/** Frame for the sign-in and PIN pages. */
export function Gate({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 pb-16">
      <svg viewBox="0 0 32 32" className="mb-8 size-12 text-primary" fill="currentColor" aria-hidden>
        <path d="M2 28h28v1.5H2zM5 18h4v9H5zM11.500 12h4v15h-4zM18 21h4v6h-4zM24.500 5h4v22h-4z" />
      </svg>
      <h1 className="text-3xl font-semibold text-balance">{title}</h1>
      <p className="mt-2 text-muted-foreground">{description}</p>
      {children}
    </main>
  );
}
