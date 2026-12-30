"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, useTransition } from "react";
import {
  ArrowLeftRight,
  ChartNoAxesCombined,
  CircleDollarSign,
  LockKeyhole,
  Mail,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { signInAction } from "@/actions/auth";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { PasswordInput } from "@/components/auth/PasswordInput";

function SignInFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const resetSuccess = searchParams.get("reset") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(urlError);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const res = await signInAction({ email, password });
      if (!res.ok) {
        setError(res.message);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }
      router.push(res.data.redirectTo);
      router.refresh();
    });
  };

  return (
    <main className="signin-page min-h-screen bg-white text-slate-900 lg:grid lg:grid-cols-2">
      <section className="relative flex min-h-[500px] flex-col overflow-hidden bg-white px-6 py-10 sm:px-10 lg:min-h-screen">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-[rgba(239,68,68,0.12)] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-[rgba(16,185,129,0.14)] blur-3xl"
        />

        <div className="relative flex flex-1 items-center justify-center">
          <div className="w-full max-w-xl text-center">
            <div className="relative mx-auto mb-8 h-44 w-full max-w-[360px]">
              <span className="absolute left-[13%] top-[39%] flex h-11 w-11 items-center justify-center rounded-full bg-white text-rose-500 shadow-lg shadow-slate-900/10">
                <ReceiptText className="h-5 w-5" />
              </span>
              <span className="absolute left-[25%] top-[13%] flex h-10 w-10 items-center justify-center rounded-full bg-white text-emerald-500 shadow-lg shadow-slate-900/10">
                <CircleDollarSign className="h-5 w-5" />
              </span>
              <span className="absolute right-[23%] top-[8%] flex h-11 w-11 items-center justify-center rounded-full bg-white text-emerald-500 shadow-lg shadow-slate-900/10">
                <ChartNoAxesCombined className="h-5 w-5" />
              </span>
              <span className="absolute right-[12%] top-[43%] flex h-10 w-10 items-center justify-center rounded-full bg-white text-emerald-500 shadow-lg shadow-slate-900/10">
                <ArrowLeftRight className="h-5 w-5" />
              </span>
              <span className="absolute bottom-[8%] left-[29%] flex h-9 w-9 items-center justify-center rounded-full bg-white text-amber-500 shadow-lg shadow-slate-900/10">
                <Wallet className="h-4 w-4" />
              </span>
              <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
                <span className="flex h-16 w-16 rotate-[-5deg] items-center justify-center rounded-2xl border border-slate-100 bg-white text-emerald-600 shadow-xl shadow-slate-900/10">
                  <Wallet className="h-8 w-8" />
                </span>
                <span className="mt-2 text-xs font-extrabold tracking-tight text-slate-700">
                  Personal Wallet
                </span>
              </div>
            </div>

            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
              Your money, in one place
            </p>
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              Track your money better.
              <br />
              Plan with confidence.
            </h2>
            <p className="mx-auto mt-5 max-w-md text-sm leading-6 text-slate-600 sm:text-base">
              Keep income, spending, savings, investments, and forex activity
              organized in one clear financial workspace.
            </p>
          </div>
        </div>

        <p className="relative pt-8 text-center text-xs font-medium text-slate-400">
          Built for a clearer view of your finances.
        </p>
      </section>

      <section className="flex min-h-[620px] items-center justify-center bg-slate-50 px-6 py-12 sm:px-10 lg:min-h-screen">
        <div className="w-full max-w-[360px]">
          <header className="mb-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Login
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Enter your credentials to sign in to your account
            </p>
          </header>

          {resetSuccess ? (
            <div
              role="status"
              className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              Your password was updated. Sign in with your new password.
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="signin-email"
                className="block text-xs font-bold text-slate-800"
              >
                Email <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="signin-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={fieldErrors.email ? "true" : "false"}
                  data-error="signin-email-err"
                  className="pf-input pf-input-with-icon"
                />
              </div>
              {fieldErrors.email?.[0] ? (
                <p id="signin-email-err" className="text-xs font-medium text-red-600">
                  Error: {fieldErrors.email[0]}
                </p>
              ) : null}
            </div>

            <PasswordInput
              id="signin-password"
              name="password"
              label="Password"
              autoComplete="current-password"
              value={password}
              onChange={setPassword}
              errorText={fieldErrors.password?.[0]}
              forceLight
              leadingIcon={<LockKeyhole className="h-4 w-4" />}
            />

            <div className="flex justify-center pt-0.5">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-slate-500 hover:text-emerald-700 hover:underline"
              >
                Forgot password? <span className="font-bold text-slate-700">Reset it</span>
              </Link>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="flex min-h-11 w-full items-center justify-center rounded-md bg-[#20252b] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#11161b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? "Signing in..." : "Login"}
            </button>
          </form>

          <GoogleAuthButton label="Continue with Google" />

          <p className="mt-6 text-center text-xs text-slate-500">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="font-bold text-emerald-600 hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInFormContent />
    </Suspense>
  );
}
