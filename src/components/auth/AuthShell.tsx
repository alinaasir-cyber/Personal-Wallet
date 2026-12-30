import Link from "next/link";
import { Wallet } from "lucide-react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  compactHeader?: boolean;
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  compactHeader = false,
}: AuthShellProps) {
  return (
    <div
      className={`min-h-screen flex flex-col justify-center items-center px-4 py-10 ${
        compactHeader
          ? "bg-emerald-50/60 dark:bg-[var(--background)]"
          : "bg-[var(--background)]"
      }`}
    >
      <div className="w-full max-w-md">
        {!compactHeader ? (
          <div className="mb-6 flex flex-col items-center text-center">
            <Link
              href="/"
              className="pf-btn-primary inline-flex h-12 w-12 items-center justify-center rounded-2xl shadow-md"
              aria-label="Personal Wallet Home"
            >
              <Wallet className="h-6 w-6" />
            </Link>
            <h1 className="pf-text-page mt-4 font-bold tracking-tight text-[var(--foreground)]">
              {title}
            </h1>
            <p className="pf-text-body mt-1 text-[var(--muted)]">{subtitle}</p>
          </div>
        ) : null}

        <div
          className={`rounded-2xl border p-6 sm:p-7 ${
            compactHeader
              ? "border-emerald-200/80 bg-[var(--surface)] shadow-lg shadow-emerald-900/5 dark:border-emerald-900/60"
              : "pf-shadow-card border-[var(--border)] bg-[var(--surface)]"
          }`}
        >
          {compactHeader ? (
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                {subtitle}
              </p>
            </div>
          ) : null}
          {children}
          {compactHeader && footer ? (
            <div className="mt-6 border-t border-[var(--border)] pt-5 text-center">
              {footer}
            </div>
          ) : null}
        </div>

        {!compactHeader && footer ? (
          <div className="pf-text-body mt-5 text-center text-[var(--muted)]">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
