"use client";

import { useState } from "react";
import type { FeatureStep } from "@/lib/features-catalog";

const DEFAULT_STEPS: FeatureStep[] = [
  {
    number: "01",
    title: "Capture finances & trades in seconds",
    description:
      "Log USD income, transactions, crypto buys, or Forex setups with your 6-rule confirmation checklist.",
    previewBadge: "STEP 01 · CAPTURE",
    previewTitle: "Personal Wallet Workspace",
    previewRows: [
      { label: "Lifetime Ledger", value: "Income, Gym, Health, Trips" },
      { label: "Forex Journal", value: "6-Rule A+ Checklist" },
    ],
  },
  {
    number: "02",
    title: "Track phases, crypto & live context",
    description:
      "Follow Prop Firm challenges from Phase 1 to Funded, watch CoinGecko spot prices, and filter Myfxbook news.",
    previewBadge: "STEP 02 · TRACK",
    previewTitle: "Live Sync & Progression",
    previewRows: [
      { label: "Prop Portfolio", value: "Phase 1 → Phase 2 → Funded" },
      { label: "Crypto & News", value: "CoinGecko + Myfxbook" },
    ],
  },
  {
    number: "03",
    title: "Analyze edge & sync payouts",
    description:
      "Review Analytics Center, P&L Calendar, and Yearly Overview, then sync funded payouts straight to Income.",
    previewBadge: "STEP 03 · GROW",
    previewTitle: "Analytics & Payout Sync",
    previewRows: [
      { label: "Analytics Center", value: "Win Rate, R:R & PDF" },
      { label: "Payouts", value: "1-Click Income Sync" },
    ],
  },
];

export function HowItWorksSection({
  steps = DEFAULT_STEPS,
  eyebrow = "HOW IT WORKS",
  heading = "How it works",
}: {
  steps?: FeatureStep[];
  eyebrow?: string;
  heading?: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = steps[activeIndex] ?? steps[0];

  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="text-center">
        <span className="pw-section-badge inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em]">
          {eyebrow}
        </span>
        <h2 className="mt-4 text-[30px] font-extrabold tracking-tight text-[#0f1728] sm:text-[40px]">
          {heading}
        </h2>
      </div>

      <div className="mt-10 grid items-center gap-6 lg:grid-cols-[1.05fr_1fr]">
        {/* Left: 01, 02, 03 Interactive Step Cards */}
        <div className="space-y-3">
          {steps.map((step, index) => {
            const active = index === activeIndex;
            return (
              <button
                key={step.number}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={`flex w-full cursor-pointer items-start gap-4 rounded-2xl border p-5 text-left transition-all duration-200 ${
                  active
                    ? "border-[#12d6a0]/60 bg-white shadow-[0_14px_34px_-12px_rgba(18,214,160,0.22)]"
                    : "border-slate-200/80 bg-white/70 hover:border-slate-300 hover:bg-white"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[12px] font-extrabold transition-colors ${
                    active
                      ? "bg-[#0f1728] text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {step.number}
                </span>
                <div>
                  <h3 className="text-[15.5px] font-bold text-[#0f1728]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
                    {step.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Interactive Preview Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-18px_rgba(15,23,42,0.14)]">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {current.previewBadge}
            </span>
          </div>

          <div className="p-6">
            <h3 className="text-[18px] font-extrabold text-[#0f1728]">
              {current.previewTitle}
            </h3>
            <p className="mt-1 text-[12.5px] text-slate-400">
              Personal Wallet · Live Workspace Preview
            </p>

            <div className="mt-5 space-y-3">
              {current.previewRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-xl border border-slate-200/75 bg-slate-50/70 px-4 py-3"
                >
                  <span className="text-[12.5px] font-semibold text-slate-500">
                    {row.label}
                  </span>
                  <span className="text-[13px] font-extrabold text-[#0f1728]">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
