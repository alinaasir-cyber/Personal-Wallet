"use client";

import Link from "next/link";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-red-500/30 bg-[var(--surface)] p-8 text-center">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        {error.message || "We could not load this page right now."}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="min-h-10 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Try again
        </button>
        <Link
          href="/dashboard"
          className="inline-flex min-h-10 items-center rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium"
        >
          Go to Overview
        </Link>
      </div>
    </div>
  );
}
