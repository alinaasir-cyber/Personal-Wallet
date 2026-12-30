import Link from "next/link";
import { Calendar } from "lucide-react";

export function ActivePeriodBadge({ label }: { label: string }) {
  return (
    <Link
      href="/settings#period"
      title="Change reporting period in Settings"
      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
    >
      <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" />
      <span>{label}</span>
    </Link>
  );
}
