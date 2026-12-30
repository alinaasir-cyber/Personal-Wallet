"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, useTransition } from "react";
import { resetPasswordAction } from "@/actions/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [codeOrToken, setCodeOrToken] = useState(searchParams.get("token") ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const res = await resetPasswordAction({ email, codeOrToken, newPassword });
      if (!res.ok) {
        setError(res.message);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }
      router.push("/signin?reset=1");
    });
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Verify with the 6-digit code or email reset link"
      footer={
        <>
          Need a new code?{" "}
          <Link href="/forgot-password" className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
            Request reset
          </Link>
        </>
      }
    >
      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="reset-email"
            className="block text-sm font-medium text-[var(--foreground)]"
          >
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            id="reset-email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="pf-input"
          />
          {fieldErrors.email?.[0] ? (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              Error: {fieldErrors.email[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reset-code"
            className="block text-sm font-medium text-[var(--foreground)]"
          >
            6-digit code or reset token <span aria-hidden="true">*</span>
          </label>
          <input
            id="reset-code"
            name="codeOrToken"
            type="text"
            autoComplete="one-time-code"
            spellCheck={false}
            required
            value={codeOrToken}
            onChange={(e) => setCodeOrToken(e.target.value)}
            className="pf-input font-mono"
          />
          {fieldErrors.codeOrToken?.[0] ? (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              Error: {fieldErrors.codeOrToken[0]}
            </p>
          ) : null}
        </div>

        <PasswordInput
          id="reset-new-password"
          name="newPassword"
          label="New password"
          autoComplete="new-password"
          value={newPassword}
          onChange={setNewPassword}
          minLength={8}
          pattern="(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9\s]).{8,}"
          helpText="At least 8 characters with uppercase, lowercase, a number, and a symbol."
          errorText={fieldErrors.newPassword?.[0]}
        />

        <button
          type="submit"
          disabled={isPending}
          className="pf-btn-primary flex w-full min-h-11 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {isPending ? "Updating password..." : "Update password"}
        </button>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordContent />
    </Suspense>
  );
}
