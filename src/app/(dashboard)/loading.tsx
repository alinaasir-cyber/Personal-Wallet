export default function Loading() {
  return (
    <div role="status" aria-label="Loading page content" className="space-y-5">
      <span className="sr-only">Loading page content...</span>
      <div aria-hidden="true" className="animate-pulse space-y-5 motion-reduce:animate-none">
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="space-y-2">
            <div className="h-6 w-40 rounded bg-[var(--surface-muted)]" />
            <div className="h-4 w-64 max-w-[70vw] rounded bg-[var(--surface-muted)]" />
          </div>
          <div className="h-10 w-28 rounded-xl bg-[var(--surface-muted)]" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="h-28 rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-64 rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
          <div className="h-64 rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      </div>
    </div>
  );
}
