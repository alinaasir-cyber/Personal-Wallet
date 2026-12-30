"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowLeft, Mail, MailCheck, Wallet } from "lucide-react";
import { forgotPasswordAction } from "@/actions/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [devPreview, setDevPreview] = useState<{
    devPreviewUrl?: string;
    devCode?: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setDevPreview(null);

    startTransition(async () => {
      const res = await forgotPasswordAction({ email });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setSentTo(email.trim());
      if (res.data.devCode || res.data.devPreviewUrl) {
        setDevPreview(res.data);
      }
    });
  };

  if (sentTo) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-10 dark:bg-[var(--background)]">
        <div className="mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-md flex-col justify-center">
          <Link
            href="/"
            className="mb-8 inline-flex items-center justify-center gap-2 self-center"
            aria-label="Personal Wallet home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-600 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <Wallet className="h-4 w-4" />
            </span>
            <span className="text-sm font-extrabold tracking-tight text-[var(--foreground)]">
              Personal <span className="text-emerald-600 dark:text-emerald-400">Wallet</span>
            </span>
          </Link>

          <section className="rounded-2xl border border-slate-200 bg-[var(--surface)] p-6 shadow-sm sm:p-8">
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300">
                <MailCheck className="h-6 w-6" />
              </span>
              <h1 className="mt-5 text-2xl font-bold tracking-tight text-[var(--foreground)]">
                Check your email
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                If an account exists for
                <br />
                <strong className="break-all text-[var(--foreground)]">{sentTo}</strong>,
                {" "}we&apos;ve sent a password reset link. It expires in 20 minutes.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                Didn&apos;t get it? Check your spam folder, or{" "}
                <button
                  type="button"
                  onClick={() => {
                    setSentTo(null);
                    setDevPreview(null);
                    setError(null);
                  }}
                  className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
                >
                  try another email.
                </button>
              </p>
            </div>

            {devPreview?.devCode ? (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-sm text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100">
                <p className="font-semibold">Local development preview (email not configured)</p>
                <p className="mt-1">
                  Reset code: <code className="font-mono font-bold">{devPreview.devCode}</code>
                </p>
                {devPreview.devPreviewUrl ? (
                  <Link
                    href={devPreview.devPreviewUrl.replace(/^https?:\/\/[^/]+/, "")}
                    className="mt-1 inline-block font-semibold underline"
                  >
                    Open reset password link
                  </Link>
                ) : null}
              </div>
            ) : null}

            <div className="mt-6 border-t border-slate-200 pt-5 text-center dark:border-[var(--border)]">
              <Link
                href="/signin"
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700 dark:text-[var(--muted)] dark:hover:text-emerald-300"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to login
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="signin-page flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] px-4 py-10">
      <Link
        href="/"
        className="mb-7 inline-flex items-center gap-2.5"
        aria-label="Personal Wallet home"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#748ffc]/35 bg-gradient-to-br from-[#12d6a0]/15 to-[#748ffc]/15 text-[#4f7cf7] shadow-xs">
          <Wallet className="h-4.5 w-4.5" />
        </span>
        <span className="text-[17px] font-extrabold tracking-tight text-[#0f1728]">
          Personal<span className="text-[#12d6a0]">Wallet</span>
        </span>
      </Link>

      <section className="w-full max-w-[440px] rounded-2xl border border-slate-200/80 bg-white p-7 shadow-[0_12px_36px_-14px_rgba(15,23,42,0.1)] sm:p-8">
        <h1 className="text-[26px] font-extrabold tracking-tight text-[#0f1728]">
          Forgot password?
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
          Enter your account email and we&apos;ll send you a link to reset your
          password.
        </p>

        {error ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="forgot-email"
              className="block text-[13px] font-bold text-[#0f1728]"
            >
              Email <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                enterKeyHint="done"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-[13.5px] font-medium text-[#0f1728] placeholder:text-slate-400 outline-none transition-colors focus:border-[#12d6a0]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[#0f1728] px-4 text-[13.5px] font-bold text-white shadow-sm transition-colors hover:bg-[#1e293b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Sending..." : "Send reset link"}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center">
          <Link
            href="/signin"
            className="inline-flex items-center gap-2 text-[13px] font-semibold text-slate-500 transition-colors hover:text-[#0f1728]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to login
          </Link>
        </div>
      </section>
    </div>
  );
}
