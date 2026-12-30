"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Calculator,
  CalendarDays,
  ChevronRight,
  Clock3,
  Eye,
  EyeOff,
  Globe,
  LayoutGrid,
  Lock,
  Mail,
  Phone,
  PieChart,
  Target,
  TrendingUp,
  User,
  Wallet,
} from "lucide-react";
import { signUpAction } from "@/actions/auth";

export default function SignUpPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const combinedName = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (combinedName.length < 2) {
      setError("Please enter your first and last name.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    startTransition(async () => {
      const res = await signUpAction({
        name: combinedName,
        email,
        password,
      });
      if (!res.ok) {
        setError(res.message);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }
      if (phone.trim()) {
        try {
          window.localStorage.setItem("pw_profile_phone", phone.trim());
        } catch {
          // ignore
        }
      }
      router.push(res.data.redirectTo);
      router.refresh();
    });
  };

  return (
    <main className="signin-page min-h-screen bg-white text-[#0f1728] lg:grid lg:grid-cols-2">
      {/* Left Showcase Panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-white px-10 py-10 text-[#0f1728] lg:flex lg:border-r lg:border-slate-100">
        {/* Soft Rose & Mint Ambient Glow matching Sign In */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-[rgba(239,68,68,0.12)] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-[rgba(16,185,129,0.14)] blur-3xl"
        />

        <div className="relative flex flex-1 flex-col items-center justify-center">
          {/* Floating Orbit Icons & Stacked Browser Mockups */}
          <div className="relative mx-auto mb-10 w-full max-w-[490px] pt-6">
            {/* 8 Floating Circular Icons */}
            <span
              aria-hidden="true"
              className="absolute left-6 top-0 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-emerald-600 shadow-lg shadow-slate-900/10"
            >
              <TrendingUp className="h-3.5 w-3.5" />
            </span>
            <span
              aria-hidden="true"
              className="absolute left-1 top-14 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-amber-500 shadow-lg shadow-slate-900/10"
            >
              <Wallet className="h-3.5 w-3.5" />
            </span>
            <span
              aria-hidden="true"
              className="absolute -left-2 top-36 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-sky-500 shadow-lg shadow-slate-900/10"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </span>
            <span
              aria-hidden="true"
              className="absolute left-3 bottom-10 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-indigo-500 shadow-lg shadow-slate-900/10"
            >
              <Clock3 className="h-3.5 w-3.5" />
            </span>
            <span
              aria-hidden="true"
              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-teal-600 shadow-lg shadow-slate-900/10"
            >
              <Globe className="h-3.5 w-3.5" />
            </span>
            <span
              aria-hidden="true"
              className="absolute -right-2 top-24 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-blue-600 shadow-lg shadow-slate-900/10"
            >
              <BarChart3 className="h-3.5 w-3.5" />
            </span>
            <span
              aria-hidden="true"
              className="absolute right-0 top-48 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-rose-500 shadow-lg shadow-slate-900/10"
            >
              <Calculator className="h-3.5 w-3.5" />
            </span>
            <span
              aria-hidden="true"
              className="absolute right-6 bottom-2 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-violet-500 shadow-lg shadow-slate-900/10"
            >
              <PieChart className="h-4 w-4" />
            </span>

            {/* Stacked 3-Window Container */}
            <div className="relative mx-auto w-[84%] pb-3 pr-10 pt-8">
              {/* Back Layer Window (3rd) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 h-[86%] w-[88%] overflow-hidden rounded-xl border border-slate-200/80 bg-white/80 shadow-xl shadow-slate-900/8"
              >
                <div className="flex items-center gap-1.5 border-b border-slate-200/70 bg-slate-100/90 px-3 py-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                </div>
                <div className="h-4 bg-[#12d6a0]/45" />
                <div className="p-3 opacity-50">
                  <div className="h-2.5 w-28 rounded bg-slate-200" />
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div className="h-10 rounded bg-slate-100" />
                    <div className="h-10 rounded bg-slate-100" />
                  </div>
                </div>
              </div>

              {/* Middle Layer Window (2nd) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-5 top-4 h-[90%] w-[90%] overflow-hidden rounded-xl border border-slate-200/90 bg-white/95 shadow-xl shadow-slate-900/10"
              >
                <div className="flex items-center gap-1.5 border-b border-slate-200/70 bg-slate-100 px-3 py-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                </div>
                <div className="flex items-center justify-between bg-[#0f9d73]/80 px-3 py-1 text-[8px] font-semibold text-white">
                  <span>Personal Wallet — Ledger, Crypto &amp; Forex</span>
                </div>
                <div className="p-3 opacity-60">
                  <p className="text-[10px] font-bold text-[#0f1728]">
                    Good morning, Trader
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div className="h-12 rounded-md border border-slate-200/70 bg-slate-50" />
                    <div className="h-12 rounded-md border border-slate-200/70 bg-slate-50" />
                  </div>
                </div>
              </div>

              {/* Foreground Dashboard Preview Window (1st) */}
              <div className="relative overflow-hidden rounded-xl border border-slate-200/90 bg-[#f4f6f8] text-[#0f1728] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)]">
                {/* Light macOS Window Bar */}
                <div className="flex items-center gap-1.5 border-b border-slate-200/70 bg-slate-100 px-3 py-2">
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                </div>

                <div className="grid grid-cols-[118px_1fr]">
                  {/* Mini Sidebar */}
                  <div className="flex flex-col justify-between border-r border-slate-200/80 bg-white px-2 py-2.5 text-[8.5px] text-slate-500">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between rounded-md bg-emerald-50 px-2 py-1 font-bold text-[#0f9d73]">
                        <span className="flex items-center gap-1.5">
                          <LayoutGrid className="h-2.5 w-2.5" />
                          Overview
                        </span>
                        <ChevronRight className="h-2.5 w-2.5" />
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-0.5">
                        <BookOpen className="h-2.5 w-2.5 text-slate-400" />
                        Transactions
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-0.5">
                        <TrendingUp className="h-2.5 w-2.5 text-slate-400" />
                        Investments
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-0.5">
                        <Wallet className="h-2.5 w-2.5 text-slate-400" />
                        Forex Journal
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-0.5">
                        <BarChart3 className="h-2.5 w-2.5 text-slate-400" />
                        Analytics
                      </div>

                      <p className="px-2 pt-2 text-[7px] font-bold uppercase tracking-wider text-slate-400">
                        TOOLS
                      </p>
                      <div className="flex items-center gap-1.5 px-2 py-0.5">
                        <Calculator className="h-2.5 w-2.5 text-slate-400" />
                        Position Calc
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-0.5">
                        <CalendarDays className="h-2.5 w-2.5 text-slate-400" />
                        Calendar
                      </div>

                      <p className="px-2 pt-2 text-[7px] font-bold uppercase tracking-wider text-slate-400">
                        PAYOUTS
                      </p>
                      <div className="flex items-center gap-1.5 px-2 py-0.5">
                        <PieChart className="h-2.5 w-2.5 text-slate-400" />
                        Payout Journal
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2 px-1">
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#0f1728] text-[7px] font-bold text-white">
                        P
                      </span>
                      <span className="truncate text-[8px] font-semibold text-[#0f1728]">
                        Personal Wallet
                      </span>
                    </div>
                  </div>

                  {/* Mini Main Area */}
                  <div className="bg-gradient-to-b from-[#f7f9fa] to-[#e9eef0]">
                    {/* Green Banner */}
                    <div className="bg-[#0f9d73] px-3 py-1.5 text-[8px] font-semibold text-white">
                      Personal Wallet — Lifetime Ledger, Crypto &amp; Forex
                    </div>

                    <div className="p-3">
                      <p className="text-[12px] font-extrabold text-[#0f1728]">
                        Good morning, Trader 👋
                      </p>
                      <p className="text-[8px] text-slate-400">
                        Your finances, crypto &amp; trading performance at a
                        glance.
                      </p>

                      {/* 2 KPI Cards */}
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        <div className="rounded-lg border border-slate-200/80 bg-white/90 p-2 shadow-2xs">
                          <div className="flex items-center justify-between">
                            <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-50 text-[#0f9d73]">
                              <BookOpen className="h-2.5 w-2.5" />
                            </span>
                            <span className="text-[7px] text-slate-400">
                              30 days
                            </span>
                          </div>
                          <p className="mt-1.5 text-[13px] font-extrabold text-[#0f1728]">
                            $24,850
                          </p>
                          <p className="text-[7.5px] text-slate-400">
                            Net Balance
                          </p>
                        </div>

                        <div className="rounded-lg border border-slate-200/80 bg-white/90 p-2 shadow-2xs">
                          <div className="flex items-center justify-between">
                            <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-50 text-[#0f9d73]">
                              <Target className="h-2.5 w-2.5" />
                            </span>
                            <span className="text-[7px] text-slate-400">
                              30 days
                            </span>
                          </div>
                          <p className="mt-1.5 text-[13px] font-extrabold text-[#0f1728]">
                            68.4%
                          </p>
                          <p className="text-[7.5px] text-slate-400">
                            Forex Win Rate
                          </p>
                        </div>
                      </div>

                      {/* Filter Pills */}
                      <div className="mt-2.5 flex items-center gap-1 text-[7.5px] font-semibold">
                        <span className="rounded-full bg-[#0f9d73] px-2 py-0.5 text-white">
                          30 days
                        </span>
                        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-500">
                          60 days
                        </span>
                        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-500">
                          90 days
                        </span>
                        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-500">
                          All
                        </span>
                      </div>

                      {/* Calendar Card */}
                      <div className="mt-2.5 rounded-lg border border-slate-200/80 bg-white/85 p-2 shadow-2xs">
                        <p className="text-[8.5px] font-bold text-[#0f1728]">
                          December 2026
                        </p>
                        <div className="mt-1.5 grid grid-cols-4 gap-1 text-center text-[7px] text-slate-400">
                          <span>Sun</span>
                          <span>Mon</span>
                          <span>Tue</span>
                          <span>Wed</span>
                          {[1, 2, 3, 4, 8, 9, 10, 11, 15, 16, 17, 18, 22, 23, 24, 25].map(
                            (d) => (
                              <span
                                key={d}
                                className={`mx-auto flex h-3.5 w-3.5 items-center justify-center rounded-full text-[7px] ${
                                  d === 24
                                    ? "bg-[#1b3a4b] font-bold text-white"
                                    : "text-slate-500"
                                }`}
                              >
                                {d}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Headline */}
          <div className="max-w-md text-center">
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-[#0f1728] sm:text-[34px]">
              Track Every Dollar.
              <br />
              Trade With Precision.
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-slate-500">
              Manage your lifetime income, expenses, live crypto portfolio, and
              complete Forex journal in one place.
            </p>
          </div>
        </div>

        <div className="relative text-center text-[11.5px] text-slate-400">
          <p>Built for clarity across finances, crypto &amp; trading!</p>
          <p className="mt-0.5 text-[10.5px] text-slate-400">
            Powered by Personal Wallet
          </p>
        </div>
      </section>

      {/* Right Sign-Up Form Panel */}
      <section className="flex min-h-screen flex-col items-center justify-center bg-white px-6 py-10 sm:px-12">
        <div className="w-full max-w-[420px]">
          <h1 className="text-[28px] font-extrabold tracking-tight text-[#0f1728]">
            Create Account
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-400">
            Enter your details below to create your account
          </p>

          {/* Google Sign-up */}
          <a
            href="/api/auth/google"
            className="mt-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-[#0f1728] shadow-2xs transition-colors hover:bg-slate-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Sign up with Google
          </a>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200/80" />
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              OR SIGN UP WITH EMAIL
            </span>
            <div className="h-px flex-1 bg-slate-200/80" />
          </div>

          {error ? (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* First & Last Name */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="signup-first-name"
                  className="mb-1.5 block text-[12px] font-semibold text-[#0f1728]"
                >
                  First name
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-first-name"
                    type="text"
                    required
                    placeholder="Randa"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-[#0f1728] placeholder:text-slate-400 outline-none transition-colors focus:border-[#12d6a0]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-last-name"
                  className="mb-1.5 block text-[12px] font-semibold text-[#0f1728]"
                >
                  Last name
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-last-name"
                    type="text"
                    required
                    placeholder="Ali"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-[#0f1728] placeholder:text-slate-400 outline-none transition-colors focus:border-[#12d6a0]"
                  />
                </div>
              </div>
            </div>
            {fieldErrors.name?.[0] ? (
              <p className="text-xs font-medium text-red-600">
                {fieldErrors.name[0]}
              </p>
            ) : null}

            {/* Email */}
            <div>
              <label
                htmlFor="signup-email"
                className="mb-1.5 block text-[12px] font-semibold text-[#0f1728]"
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  required
                  placeholder="m@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10.5 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-[#0f1728] placeholder:text-slate-400 outline-none transition-colors focus:border-[#12d6a0]"
                />
              </div>
              {fieldErrors.email?.[0] ? (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.email[0]}
                </p>
              ) : null}
            </div>

            {/* Phone */}
            <div>
              <label
                htmlFor="signup-phone"
                className="mb-1.5 block text-[12px] font-semibold text-[#0f1728]"
              >
                Phone number
              </label>
              <div className="relative">
                <Phone
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="signup-phone"
                  type="tel"
                  placeholder="+252 61-*******"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10.5 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-[#0f1728] placeholder:text-slate-400 outline-none transition-colors focus:border-[#12d6a0]"
                />
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="signup-password"
                  className="mb-1.5 block text-[12px] font-semibold text-[#0f1728]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    pattern="(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9\s]).{8,}"
                    placeholder="••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-[13px] text-[#0f1728] placeholder:text-slate-400 outline-none transition-colors focus:border-[#12d6a0]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-confirm-password"
                  className="mb-1.5 block text-[12px] font-semibold text-[#0f1728]"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    placeholder="••••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-[13px] text-[#0f1728] placeholder:text-slate-400 outline-none transition-colors focus:border-[#12d6a0]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={
                      showConfirm ? "Hide confirm password" : "Show confirm password"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
            {fieldErrors.password?.[0] ? (
              <p className="text-xs font-medium text-red-600">
                {fieldErrors.password[0]}
              </p>
            ) : (
              <p className="text-[11px] text-slate-400">
                Min 8 chars with uppercase, lowercase, number, and symbol.
              </p>
            )}

            {/* Terms checkbox */}
            <label className="flex cursor-pointer items-center gap-2.5 pt-0.5 text-[12px] text-slate-500">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#12d6a0]"
              />
              <span>
                I accept the{" "}
                <span className="font-semibold text-[#12d6a0]">
                  Terms of Service
                </span>{" "}
                and{" "}
                <span className="font-semibold text-[#12d6a0]">
                  Privacy Policy
                </span>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="mt-1 flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[#49c597] px-4 text-[13.5px] font-bold text-white shadow-sm transition-colors hover:bg-[#3cb487] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-[12.5px] text-slate-500">
            Already have an account?{" "}
            <Link
              href="/signin"
              className="font-semibold text-[#12d6a0] hover:underline"
            >
              Sign in
            </Link>
          </p>

          <div className="mt-5 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-400 transition-colors hover:text-[#0f1728]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to home
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
