"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto max-w-sm px-4 py-24 text-center">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="mt-2 text-muted">Your data is safe. Check your connection and try again.</p>
      <button className="btn mt-6" onClick={retry}>
        Try again
      </button>
    </main>
  );
}
