import Link from "next/link";
import { FeaturesMenu } from "@/components/landing/FeaturesMenu";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Coins,
  Database,
  Dumbbell,
  FileSpreadsheet,
  Globe,
  Heart,
  HeartPulse,
  Layers,
  Lock,
  NotebookPen,
  Plane,
  Receipt,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
  Zap,
} from "lucide-react";

interface LandingPageProps {
  isAuthenticated: boolean;
}

const CAPABILITY_TICKER = [
  "USD Lifetime Ledger",
  "Live Crypto Prices",
  "Forex Trading Journal",
  "A+ 6-Rule Checklist",
  "Economic Calendar",
  "Routine & Goals",
  "Payout Journal",
  "Certificates Vault",
  "Rich-Text Notebook",
];

const BENEFITS = [
  {
    icon: Wallet,
    title: "Lifetime USD Ledger",
    description:
      "Track income, gym & fitness, vacation trips, health bills, and outings in one consistent USD timeline.",
    badgeCls: "bg-[#12d6a0]/14 text-[#0b8a6b]",
  },
  {
    icon: TrendingUp,
    title: "Live Market Context",
    description:
      "Monitor real-time crypto spot valuations alongside a live Myfxbook economic calendar filtered by pairs and impact.",
    badgeCls: "bg-[#10b981]/14 text-[#087d49]",
  },
  {
    icon: CheckCircle2,
    title: "6-Rule A+ Checklist",
    description:
      "Score every Forex setup automatically from A+ to F with custom checklists, psychology tags, and risk calculation.",
    badgeCls: "bg-amber-400/20 text-amber-800",
  },
  {
    icon: ShieldCheck,
    title: "Secure Auth & Sync",
    description:
      "Protected sessions, Sign in with Google, password reset codes, and private per-user Neon PostgreSQL storage.",
    badgeCls: "bg-emerald-500/14 text-emerald-800",
  },
  {
    icon: Receipt,
    title: "Receipts & Memories",
    description:
      "Attach medical PDF/image receipts to Health expenses and keep outing photos tied directly to Dates & Outings.",
    badgeCls: "bg-rose-400/18 text-rose-800",
  },
  {
    icon: FileSpreadsheet,
    title: "CSV & PDF Exports",
    description:
      "Generate clean income reports, print Forex analytics to PDF, and export payout records to CSV whenever needed.",
    badgeCls: "bg-emerald-500/14 text-emerald-800",
  },
];

const MARQUEE_ROW_1 = [
  "Lifetime USD Tracking",
  "Forex Risk Calculator",
  "Crypto Entry vs Live Price",
  "Medical Receipt Vault",
  "Vacation Trip Budgets",
  "Daily Routine Streaks",
];

const MARQUEE_ROW_2 = [
  "6-Rule Trade Grading",
  "Payout Sync to Income",
  "Economic Calendar Live",
  "Date Photo Memories",
  "Rich-Text Notebook",
  "CSV & PDF Exports",
];

const COMPARISON_PW = [
  "Personal finances, crypto & Forex unified in one workspace",
  "Automatic A+ to F trade grading from your confirmation rules",
  "Live crypto prices & Unrealized P&L without manual sheet edits",
  "Receipts, trip budgets, certificates & notes accessible anywhere",
  "One-click payout sync straight into Income → Forex Payouts",
];

const COMPARISON_OTHERS = [
  "Scattered spreadsheets, phone notes, and paper notebooks",
  "No structured checklist or psychology tracking before entry",
  "Outdated balances that require constant manual recalculation",
  "Lost hospital receipts, forgotten trip totals & missing photos",
  "Hard to connect trading payouts with real-life cashflow",
];

const INTEGRATIONS = [
  {
    name: "CoinGecko",
    role: "Live Crypto Prices",
    description:
      "Fetches current market prices so your portfolio cost basis and unrealized P&L stay up to date automatically.",
    icon: Coins,
    accent: "bg-emerald-500/14 text-emerald-700 border-emerald-200/80",
  },
  {
    name: "Myfxbook",
    role: "Economic Calendar",
    description:
      "Streams upcoming macro news right inside Forex Tools with pair and high/medium/low impact filtering.",
    icon: Globe,
    accent: "bg-emerald-500/14 text-emerald-700 border-emerald-200/80",
  },
  {
    name: "Google OAuth",
    role: "Fast Secure Sign-In",
    description:
      "Sign in effortlessly alongside email/password accounts and verified password-reset emails.",
    icon: Lock,
    accent: "bg-emerald-500/14 text-emerald-700 border-emerald-200/80",
  },
  {
    name: "Neon PostgreSQL",
    role: "Cloud Database",
    description:
      "Reliable serverless Postgres storing every transaction, trade, checklist, note, receipt, and goal securely.",
    icon: Database,
    accent: "bg-teal-500/14 text-teal-700 border-teal-200/80",
  },
];

const FAQS = [
  {
    q: "What makes Personal Wallet different from a basic expense tracker?",
    a: "Personal Wallet combines lifetime personal cashflow (Income, Gym, Vacations, Health + Receipts, Dates + Photos) with a live Crypto Portfolio and a complete Forex workspace — including Trading Journal, Routine Tracker, Notebook, Certificates, Economic Calendar, and Payouts.",
  },
  {
    q: "Is everything tracked in USD?",
    a: "Yes. Every ledger entry, vacation budget, crypto cost basis, Forex trade P&L, and payout record uses USD consistently so your totals and net cashflow always reconcile cleanly.",
  },
  {
    q: "Can I customize the Forex confirmation checklist and pairs?",
    a: "Absolutely. You start with your default 6-rule confirmation checklist and pairs, and you can create custom checklists or add/remove trading pairs anytime inside the Trading Journal modal.",
  },
  {
    q: "Are my receipts, photos, and trading data private?",
    a: "Yes. Every database query and file endpoint verifies your authenticated session and user ownership, ensuring only you can view or download your medical receipts, outing photos, notes, and trades.",
  },
  {
    q: "Do I need a paper notebook when taking trades on the go?",
    a: "No. Log entries, checklist confirmations, psychology tags, and trade reflections directly in the Trading Journal and Rich-Text Notebook from any desktop or mobile browser.",
  },
];

export function LandingPage({ isAuthenticated }: LandingPageProps) {
  const primaryHref = isAuthenticated ? "/dashboard" : "/signup";
  const primaryLabel = isAuthenticated ? "Open Dashboard" : "Get Started Free";

  return (
    <div className="pw-landing relative min-h-screen overflow-x-clip">
      {/* Subtle grid backdrop */}
      <div
        aria-hidden="true"
        className="pw-landing-grid-bg pointer-events-none absolute inset-x-0 top-0 h-[760px]"
      />

      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-40 border-b border-[#0f172a]/[0.07] bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] text-white shadow-[0_8px_20px_-6px_rgba(16,185,129,0.45)]">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-[15px] font-extrabold tracking-tight text-[#0f1728]">
              Personal Wallet
            </span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-7 text-[13.5px] font-semibold text-[#0f1728]/70 md:flex"
          >
            <FeaturesMenu isAuthenticated={isAuthenticated} />
            <a
              href="#how-it-works"
              className="transition-colors hover:text-[#0f1728]"
            >
              How it Works
            </a>
            <a href="#faq" className="transition-colors hover:text-[#0f1728]">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                href="/forex"
                className="hidden rounded-full border border-[#0f172a]/[0.1] bg-white/85 px-4 py-2 text-[13px] font-bold text-[#0f1728] transition hover:border-[#12d6a0]/50 sm:inline-flex"
              >
                Forex Hub
              </Link>
            ) : (
              <Link
                href="/signin"
                className="rounded-full border border-[#0f172a]/[0.1] bg-white/85 px-4 py-2 text-[13px] font-bold text-[#0f1728] transition hover:border-[#10b981]/35"
              >
                Sign in
              </Link>
            )}
            <Link
              href={primaryHref}
              className="pw-brand-cta inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* 1. Hero Section */}
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full pw-section-badge px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em]">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#12d6a0]" aria-hidden="true" />
            <span>Income · Gym · Vacation · Health · Dates · Crypto · Forex</span>
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl !font-sans !text-[34px] !font-extrabold !leading-[1.1] !tracking-[-0.03em] !text-[#0f1728] sm:!text-[50px] lg:!text-[58px]">
            Every Part of Your{" "}
            <span className="bg-[linear-gradient(135deg,#0ea58a_0%,#10b981_100%)] bg-clip-text text-transparent">
              Money &amp; Life
            </span>{" "}
            in One Wallet
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-[15.5px] leading-relaxed text-[#0f1728]/65 sm:text-[17px]">
            Track income, gym &amp; supplements, vacation trips, health receipts, date memories,
            live crypto holdings, and your complete Forex workspace in one calm USD dashboard.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={primaryHref}
              className="pw-brand-cta inline-flex min-h-12 items-center gap-2 rounded-xl px-7 py-3 text-[14.5px] font-bold"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {!isAuthenticated ? (
              <Link
                href="/signin"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#0f172a]/[0.1] bg-white/85 px-6 py-3 text-[14.5px] font-bold text-[#0f1728] shadow-[0_10px_24px_-12px_rgba(15,23,42,0.14)] transition hover:border-[#10b981]/35 hover:bg-white"
              >
                Sign in to Workspace
              </Link>
            ) : (
              <Link
                href="/forex"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#0f172a]/[0.1] bg-white/85 px-6 py-3 text-[14.5px] font-bold text-[#0f1728] shadow-[0_10px_24px_-12px_rgba(15,23,42,0.14)] transition hover:border-[#12d6a0]/45 hover:bg-white"
              >
                Open Forex Dashboard
              </Link>
            )}
          </div>

          {/* 3D Tilted Dashboard Preview */}
          <div className="mx-auto mt-12 max-w-6xl">
            <div className="pw-tilt-preview pw-glass-surface overflow-hidden rounded-[28px] p-3 text-left sm:p-5">
              {/* Mini Window Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0f172a]/[0.07] bg-white/80 px-4 py-3">
                <div>
                  <p className="text-[14px] font-extrabold text-[#0f1728]">
                    Welcome back 👋
                  </p>
                  <p className="text-[11.5px] text-[#0f1728]/50">
                    All 7 core modules — cashflow, lifestyle, live crypto &amp; Forex in one view.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0f172a]/[0.08] bg-[#0f172a]/[0.04] px-3 py-1 text-[11px] font-bold text-[#0f1728]">
                    <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
                    Live
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0f172a]/[0.08] bg-white px-3 py-1 text-[11px] font-bold text-[#0f1728]/70">
                    <span className="h-2 w-2 rounded-full bg-[#10b981]" />
                    USD
                  </span>
                </div>
              </div>

              {/* 7-card Pastel Strip Preview (All Core Modules) */}
              <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                {[
                  { label: "Income", value: "+$8,450", sub: "Salary & Payouts", cls: "forex-kpi-teal" },
                  { label: "Gym & Fitness", value: "$240", sub: "Gear & Supps", cls: "forex-kpi-lime" },
                  { label: "Vacation", value: "$1,280", sub: "2 Trips · Budget", cls: "forex-kpi-blue" },
                  { label: "Health", value: "$390", sub: "Self & Others · PDF", cls: "forex-kpi-amber" },
                  { label: "Dates", value: "$315", sub: "6 Outings · Photos", cls: "forex-kpi-blue" },
                  { label: "Crypto Live", value: "$20.5K", sub: "BTC · SOL · ETH", cls: "forex-kpi-teal" },
                  { label: "Forex Edge", value: "+$2,480", sub: "72% WR · 3 Accts", cls: "forex-kpi-amber" },
                ].map((c) => (
                  <div
                    key={c.label}
                    className={`forex-kpi-card ${c.cls} rounded-2xl border p-3`}
                  >
                    <p className="truncate text-[10.5px] font-bold text-[#0f1728]/70">
                      {c.label}
                    </p>
                    <p className="mt-1.5 text-[18px] font-extrabold tracking-tight text-[#0f1728] tabular-nums">
                      {c.value}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] font-medium text-[#0f1728]/50">
                      {c.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Bottom preview row: Personal Life & Cashflow + Crypto Live + Forex Suite */}
              <div className="mt-3.5 grid gap-3 lg:grid-cols-12">
                <div className="rounded-2xl border border-[#0f172a]/[0.07] bg-white/85 p-3.5 lg:col-span-4">
                  <div className="flex items-center justify-between text-[12px] font-bold text-[#0f1728]">
                    <span>Life &amp; Cashflow</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      5 Modules
                    </span>
                  </div>
                  <div className="mt-3 space-y-1.5 text-[11px]">
                    {[
                      { icon: TrendingUp, name: "Income Overview", meta: "+$8,450", tone: "text-emerald-700 bg-emerald-50/80" },
                      { icon: Dumbbell, name: "Gym & Supplements", meta: "$240", tone: "text-lime-700 bg-lime-50/80" },
                      { icon: Plane, name: "Vacation Trips", meta: "$1,280", tone: "text-emerald-700 bg-emerald-50/80" },
                      { icon: HeartPulse, name: "Health + PDF Receipts", meta: "$390", tone: "text-rose-700 bg-rose-50/80" },
                      { icon: Heart, name: "Dates & Memories", meta: "$315", tone: "text-emerald-700 bg-emerald-50/80" },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.name}
                          className="flex items-center justify-between rounded-xl border border-[#0f172a]/[0.06] bg-slate-50/70 px-2.5 py-1.5"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${item.tone}`}>
                              <Icon className="h-3 w-3" aria-hidden="true" />
                            </span>
                            <span className="truncate font-semibold text-[#0f1728]">{item.name}</span>
                          </span>
                          <span className="shrink-0 font-bold text-[#0f1728]/80 tabular-nums">
                            {item.meta}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#0f172a]/[0.07] bg-white/85 p-3.5 lg:col-span-4">
                  <div className="flex items-center justify-between text-[12px] font-bold text-[#0f1728]">
                    <span>Live Crypto Portfolio</span>
                    <span className="text-[10.5px] font-semibold text-[#10b981]">USD Live</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {[
                      { coin: "BTC", name: "Bitcoin", val: "$12,450", chg: "+6.4%" },
                      { coin: "SOL", name: "Solana", val: "$3,180", chg: "+11.2%" },
                      { coin: "ETH", name: "Ethereum", val: "$4,920", chg: "+2.9%" },
                    ].map((row) => (
                      <div
                        key={row.coin}
                        className="flex items-center justify-between rounded-xl border border-[#0f172a]/[0.06] bg-slate-50/70 px-3 py-2 text-[11.5px]"
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] text-[9.5px] font-extrabold text-white">
                            {row.coin}
                          </span>
                          <span className="font-bold text-[#0f1728]">{row.name}</span>
                        </div>
                        <div className="text-right tabular-nums">
                          <span className="font-bold text-[#0f1728]">{row.val}</span>
                          <span className="ml-2 font-semibold text-emerald-700">{row.chg}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#0f172a]/[0.07] bg-white/85 p-3.5 lg:col-span-4">
                  <div className="flex items-center justify-between text-[12px] font-bold text-[#0f1728]">
                    <span>Forex Trading Suite</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      6/6 · A+
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-5 gap-1 text-center text-[9.5px] font-bold">
                    {["+$420", "-$110", "+$680", "+$310", "+$510"].map((val, idx) => (
                      <div
                        key={idx}
                        className={`rounded-lg border px-1 py-2 tabular-nums ${val.startsWith("+")
                          ? "border-emerald-200/80 bg-emerald-50/90 text-emerald-800"
                          : "border-rose-200/80 bg-rose-50/90 text-rose-800"
                          }`}
                      >
                        {val}
                      </div>
                    ))}
                  </div>
                  <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-emerald-200/70 bg-emerald-50/60 px-2.5 py-1.5 text-[10.5px] font-semibold text-[#0f1728]/80">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0ea58a]" aria-hidden="true" />
                    <span className="truncate">Trend · Zone · Liquidity · CTB · Momentum</span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-bold text-[#0f1728]/65">
                    {["Journal", "Routine", "Calendar", "Notebook", "Certificates", "Payouts"].map(
                      (tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-[#0f172a]/[0.07] bg-slate-50 px-2 py-0.5"
                        >
                          {tag}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Capability Marquee */}
          <div className="pw-marquee-mask mt-12 overflow-hidden py-2">
            <div className="pw-marquee-track pw-marquee-left flex w-max items-center gap-8 text-[13.5px] font-bold text-[#0f1728]/45">
              {[...CAPABILITY_TICKER, ...CAPABILITY_TICKER].map((item, i) => (
                <span key={`${item}-${i}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#12d6a0]" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Features 2x2 Bento Grid */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="pw-section-badge inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em]">
              Core Modules
            </span>
            <h2 className="mt-4 text-[32px] font-extrabold tracking-tight text-[#0f1728] sm:text-[42px]">
              Everything You Track, Built to Fit Together
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#0f1728]/60">
              One clean workspace replacing scattered sheets, photo folders, and paper trade notebooks.
            </p>
          </div>

          <div className="mt-12 grid gap-5 lg:grid-cols-12">
            {/* Bento 1: Personal Life & Cashflow */}
            <article className="pw-glass-card flex flex-col justify-between overflow-hidden rounded-[22px] p-6 lg:col-span-5">
              <div>
                <h3 className="text-[22px] font-extrabold tracking-tight text-[#0f1728]">
                  Life &amp; Cashflow
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#0f1728]/65">
                  Organize Income streams, Gym memberships &amp; supplements, Vacation trips with budgets,
                  Health receipts, and Date memories cleanly.
                </p>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-2.5">
                {[
                  { icon: TrendingUp, label: "Income Overview", cls: "bg-emerald-50 border-emerald-200/80 text-emerald-800" },
                  { icon: Plane, label: "Vacation Trips", cls: "bg-emerald-50 border-emerald-200/80 text-emerald-800" },
                  { icon: HeartPulse, label: "Health + PDF", cls: "bg-rose-50 border-rose-200/80 text-rose-800" },
                  { icon: Heart, label: "Dates & Photos", cls: "bg-emerald-50 border-emerald-200/80 text-emerald-800" },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <div
                      key={m.label}
                      className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-[13px] font-bold ${m.cls}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            </article>

            {/* Bento 2: Forex Trading Journal */}
            <article className="pw-glass-card flex flex-col justify-between overflow-hidden rounded-[22px] p-6 lg:col-span-7">
              <div>
                <h3 className="text-[22px] font-extrabold tracking-tight text-[#0f1728]">
                  Forex Trading Journal &amp; Analytics
                </h3>
                <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-[#0f1728]/65">
                  Log executions with your 6-rule confirmation checklist, built-in risk calculator,
                  psychology tags, account linking, and instant A+ to F grading.
                </p>
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4">
                  <BookOpen className="h-5 w-5 text-[#0ea58a]" aria-hidden="true" />
                  <p className="mt-3 text-[13.5px] font-bold text-[#0f1728]">3 Journal Views</p>
                  <p className="mt-1 text-[12px] text-[#0f1728]/60">
                    Table, Gallery &amp; Calendar synced to your pairs and sessions.
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4">
                  <BarChart3 className="h-5 w-5 text-[#10b981]" aria-hidden="true" />
                  <p className="mt-3 text-[13.5px] font-bold text-[#0f1728]">PDF Analytics</p>
                  <p className="mt-1 text-[12px] text-[#0f1728]/60">
                    Filter by account, symbol, session &amp; date range, then export.
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4">
                  <Award className="h-5 w-5 text-amber-600" aria-hidden="true" />
                  <p className="mt-3 text-[13.5px] font-bold text-[#0f1728]">Certificates</p>
                  <p className="mt-1 text-[12px] text-[#0f1728]/60">
                    Frame every passed phase, funded account, and payout milestone.
                  </p>
                </div>
              </div>
            </article>

            {/* Bento 3: Crypto Portfolio */}
            <article className="pw-glass-card flex flex-col justify-between overflow-hidden rounded-[22px] p-6 lg:col-span-7">
              <div>
                <h3 className="text-[22px] font-extrabold tracking-tight text-[#0f1728]">
                  Live Crypto Portfolio
                </h3>
                <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-[#0f1728]/65">
                  Record every coin buy/sell with your exact entry price in USD and compare live
                  market values against your invested cost basis instantly.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-[#0f172a]/[0.07] bg-white/85 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] text-white shadow-sm">
                  <Coins className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-[140px] flex-1">
                  <p className="text-[13px] font-bold text-[#0f1728]">Real-Time Spot Valuation</p>
                  <p className="text-[12px] text-[#0f1728]/55">
                    Entry point · Quantity · Live USD price · Unrealized P&amp;L
                  </p>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[12px] font-bold text-emerald-800">
                  Live CoinGecko Feed
                </span>
              </div>
            </article>

            {/* Bento 4: Routine, Notebook & Payouts */}
            <article className="pw-glass-card flex flex-col justify-between overflow-hidden rounded-[22px] p-6 lg:col-span-5">
              <div>
                <h3 className="text-[22px] font-extrabold tracking-tight text-[#0f1728]">
                  Routine, Notes &amp; Payouts
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#0f1728]/65">
                  Stay disciplined with morning/evening routines, rich-text trade notes, and payouts
                  synced right back into your personal income.
                </p>
              </div>
              <div className="mt-6 space-y-2">
                {[
                  { icon: CalendarCheck, text: "Morning & Evening Routine + Goals" },
                  { icon: NotebookPen, text: "Distraction-free Rich-Text Notebook" },
                  { icon: Layers, text: "Payout Dashboard & Payout Journal" },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.text}
                      className="flex items-center gap-2.5 rounded-xl border border-[#0f172a]/[0.07] bg-white/85 px-3.5 py-2.5 text-[13px] font-semibold text-[#0f1728]"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[#0ea58a]" aria-hidden="true" />
                      <span>{item.text}</span>
                    </div>
                  );
                })}
              </div>
            </article>
          </div>
        </section>

        {/* 3. Benefits 3x2 Grid + 2-Row Pill Marquee */}
        <section id="benefits" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="pw-section-badge inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em]">
              Benefits
            </span>
            <h2 className="mt-4 text-[32px] font-extrabold tracking-tight text-[#0f1728] sm:text-[42px]">
              Why Choose Personal Wallet?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#0f1728]/60">
              Thoughtful tools engineered for real daily habits — both at your desk and on the move.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="pw-glass-card rounded-[20px] p-6">
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${item.badgeCls}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[18px] font-bold text-[#0f1728]">{item.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#0f1728]/62">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>

          {/* 2-Row Pill Marquee */}
          <div className="pw-marquee-mask mt-10 space-y-3 overflow-hidden py-1">
            <div className="pw-marquee-track pw-marquee-left flex w-max gap-3">
              {[...MARQUEE_ROW_1, ...MARQUEE_ROW_1].map((pill, idx) => (
                <span
                  key={`r1-${pill}-${idx}`}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#0f172a]/[0.08] bg-white/85 px-4 py-2 text-[13px] font-semibold text-[#0f1728]/80 shadow-xs"
                >
                  <Zap className="h-3.5 w-3.5 text-[#12d6a0]" aria-hidden="true" />
                  {pill}
                </span>
              ))}
            </div>
            <div className="pw-marquee-track pw-marquee-right flex w-max gap-3">
              {[...MARQUEE_ROW_2, ...MARQUEE_ROW_2].map((pill, idx) => (
                <span
                  key={`r2-${pill}-${idx}`}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#0f172a]/[0.08] bg-white/85 px-4 py-2 text-[13px] font-semibold text-[#0f1728]/80 shadow-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#10b981]" aria-hidden="true" />
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Integrations Crosshair Hub */}
        <section id="integrations" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="pw-section-badge inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em]">
              Integrations
            </span>
            <h2 className="mt-4 text-[32px] font-extrabold tracking-tight text-[#0f1728] sm:text-[42px]">
              Connected to Real Live Data
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#0f1728]/60">
              Powered by trusted APIs and cloud infrastructure so every balance and news alert stays fresh.
            </p>
          </div>

          <div className="relative mt-12">
            {/* Crosshair hairlines + central hub on desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden items-center justify-center md:flex"
            >
              <div className="h-px w-full bg-[linear-gradient(90deg,transparent,rgba(16,185,129,0.28),transparent)]" />
              <div className="absolute h-full w-px bg-[linear-gradient(180deg,transparent,rgba(18,214,160,0.28),transparent)]" />
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#10b981]/20 bg-white/70 shadow-[0_0_50px_rgba(16,185,129,0.2)] backdrop-blur-md">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] text-white shadow-lg">
                  <Wallet className="h-6 w-6" />
                </span>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2 md:gap-10">
              {INTEGRATIONS.map((int) => {
                const Icon = int.icon;
                return (
                  <article
                    key={int.name}
                    className="pw-glass-card relative z-10 rounded-[20px] p-6 md:p-7"
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${int.accent}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-[17px] font-bold text-[#0f1728]">{int.name}</h3>
                        <p className="text-[12px] font-semibold text-[#0f1728]/50">{int.role}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-[14px] leading-relaxed text-[#0f1728]/65">
                      {int.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Comparison */}
        <section id="compare" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="pw-section-badge inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em]">
              Comparison
            </span>
            <h2 className="mt-4 text-[32px] font-extrabold tracking-tight text-[#0f1728] sm:text-[42px]">
              Why Personal Wallet Stands Out
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#0f1728]/60">
              Stop juggling paper notebooks, separate apps, and outdated spreadsheets.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-2">
            <article className="relative overflow-hidden rounded-[22px] border border-[#12d6a0]/35 bg-[linear-gradient(155deg,#effcf7_0%,#f5f7ff_55%,#eef2ff_100%)] p-7 shadow-[0_22px_50px_-18px_rgba(18,214,160,0.28)]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[20px] font-extrabold text-[#0f1728]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] text-white">
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                  </span>
                  Personal Wallet
                </span>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                  All-in-One
                </span>
              </div>
              <ul className="mt-6 space-y-3.5">
                {COMPARISON_PW.map((line) => (
                  <li key={line} className="flex items-start gap-3 text-[14px] font-medium text-[#0f1728]">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#12d6a0]/20 text-[#0b7e62]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="pw-glass-card rounded-[22px] p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[20px] font-extrabold text-[#0f1728]/75">
                  Manual Sheets &amp; Notes
                </span>
                <span className="rounded-full bg-slate-200/80 px-3 py-1 text-[11px] font-bold text-slate-600">
                  Traditional
                </span>
              </div>
              <ul className="mt-6 space-y-3.5">
                {COMPARISON_OTHERS.map((line) => (
                  <li key={line} className="flex items-start gap-3 text-[14px] text-[#0f1728]/60">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* 6. Interactive How it Works Showcase */}
        <HowItWorksSection />

        {/* 7. FAQ Accordion */}
        <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="pw-section-badge inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em]">
              FAQ
            </span>
            <h2 className="mt-4 text-[32px] font-extrabold tracking-tight text-[#0f1728] sm:text-[40px]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => (
              <details
                key={item.q}
                open={idx === 0 || undefined}
                className="pw-faq-item pw-glass-card rounded-2xl px-5 py-4"
              >
                <summary className="flex items-center justify-between gap-4 text-[15px] font-bold text-[#0f1728]">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="pw-faq-chevron h-4 w-4 shrink-0 text-[#10b981]"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 pr-6 text-[14px] leading-relaxed text-[#0f1728]/65">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* 8. Final CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[28px] border border-[#0f172a]/[0.08] bg-[linear-gradient(125deg,#effcf7_0%,#f5f7ff_48%,#e5f6f0_100%)] px-6 py-14 text-center shadow-[0_24px_65px_-20px_rgba(15,23,42,0.12)] sm:px-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[#12d6a0]/16 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-[#10b981]/18 blur-3xl"
            />
            <div className="relative z-10">
              <span className="pw-section-badge inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em]">
                Ready to Start
              </span>
              <h2 className="mx-auto mt-4 max-w-2xl text-[32px] font-extrabold tracking-tight text-[#0f1728] sm:text-[42px]">
                Bring Your Entire Financial World Together
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#0f1728]/62">
                Sign in to your Personal Wallet workspace or create a new account in under a minute.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={primaryHref}
                  className="pw-brand-cta inline-flex min-h-12 items-center gap-2 rounded-xl px-7 py-3 text-[14.5px] font-bold"
                >
                  <span>{primaryLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {!isAuthenticated ? (
                  <Link
                    href="/signin"
                    className="inline-flex min-h-12 items-center rounded-xl border border-[#0f172a]/[0.12] bg-white/90 px-6 py-3 text-[14.5px] font-bold text-[#0f1728] shadow-xs transition hover:bg-white"
                  >
                    Sign in
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#0f172a]/[0.07] bg-white/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] text-white">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[14px] font-extrabold text-[#0f1728]">Personal Wallet</p>
              <p className="text-[12px] text-[#0f1728]/50">
                Lifetime USD Ledger · Crypto · Forex Journal
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-semibold text-[#0f1728]/65">
            <a href="#features" className="hover:text-[#0f1728]">Features</a>
            <a href="#benefits" className="hover:text-[#0f1728]">Benefits</a>
            <a href="#integrations" className="hover:text-[#0f1728]">Integrations</a>
            <a href="#compare" className="hover:text-[#0f1728]">Compare</a>
            <a href="#faq" className="hover:text-[#0f1728]">FAQ</a>
            <Link href="/signin" className="hover:text-[#0f1728]">Sign in</Link>
            <Link href="/signup" className="hover:text-[#0f1728]">Create account</Link>
            <Link href="/privacy-policy" className="hover:text-[#0f1728]">Privacy Policy</Link>
          </div>
        </div>
        <div className="border-t border-[#0f172a]/[0.06] py-4 text-center text-[12px] text-[#0f1728]/45">
          © 2026 Personal Wallet. All rights reserved.
        </div>
      </footer>

      {/* Subtle progressive bottom viewport fade */}
      <div
        aria-hidden="true"
        className="pw-bottom-fade pointer-events-none fixed inset-x-0 bottom-0 z-30 h-12"
      />
    </div>
  );
}
