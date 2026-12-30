import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        The page you requested does not exist.
      </p>
      <Link
        href="/dashboard"
        className="mt-5 inline-flex min-h-10 items-center rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
