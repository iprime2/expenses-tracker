import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in · Expense Tracker" };

const ERRORS: Record<string, string> = {
  failed: "GitHub sign-in didn't complete. Please try again.",
  "not-allowed": "That GitHub account isn't allowed to use this app.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getUser()) redirect("/pin");
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4">
      <h1 className="text-2xl font-semibold">Expense Tracker</h1>
      <p className="mt-2 text-muted">Sign in to see your banks and expenses.</p>
      {message && (
        <p role="alert" className="mt-4 text-danger">
          {message}
        </p>
      )}
      {/* A plain link: the OAuth route must not be prefetched. */}
      <a href="/api/auth/github" className="btn mt-6 text-center">
        Continue with GitHub
      </a>
    </main>
  );
}
