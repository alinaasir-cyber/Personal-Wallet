"use client";

import { useEffect, useRef, useState } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Calculator,
  CalendarDays,
  ChevronDown,
  Coins,
  FileText,
  Lock,
  NotebookPen,
  Sparkles,
  Wallet,
} from "lucide-react";

interface FeatureEntry {
  title: string;
  description: string;
  href: string;
  icon: typeof BookOpen;
  iconBoxCls: string;
}

interface FeatureColumn {
  heading: string;
  items: FeatureEntry[];
}

const FEATURE_COLUMNS: FeatureColumn[] = [
  {
    heading: "JOURNAL",
    items: [
      {
        title: "Trading Journal",
        description:
          "Log every trade with 6-rule checklists, psychology tags, and chart snapshots.",
        href: "/features/trading-journal",
        icon: BookOpen,
        iconBoxCls: "bg-indigo-50 text-indigo-600",
      },
      {
        title: "Daily Routine",
        description:
          "Track daily trading habits, focus tasks, and discipline goals every day.",
        href: "/features/daily-routine",
        icon: CalendarDays,
        iconBoxCls: "bg-sky-50 text-sky-600",
      },
      {
        title: "Notebook",
        description:
          "Rich-text notes for trade setups, rules, and post-session lessons.",
        href: "/features/notebook",
        icon: NotebookPen,
        iconBoxCls: "bg-slate-100 text-slate-700",
      },
    ],
  },
  {
    heading: "ANALYZE",
    items: [
      {
        title: "Analytics Center",
        description:
          "Win rate, R:R, and breakdowns by session, symbol, and setup grade.",
        href: "/features/analytics",
        icon: BarChart3,
        iconBoxCls: "bg-violet-50 text-violet-600",
      },
      {
        title: "P&L Calendar",
        description:
          "Daily P&L, yearly overview matrix, equity curve, and day details.",
        href: "/features/pnl-calendar",
        icon: CalendarDays,
        iconBoxCls: "bg-emerald-50 text-emerald-600",
      },
      {
        title: "Certificates Vault",
        description:
          "Store passed evaluation and funded certificates in one gallery.",
        href: "/features/certificates",
        icon: Award,
        iconBoxCls: "bg-cyan-50 text-cyan-600",
      },
    ],
  },
  {
    heading: "PROP & FINANCE",
    items: [
      {
        title: "Prop Portfolio",
        description:
          "Track prop firm accounts from Phase 1 to Phase 2 to Funded.",
        href: "/features/prop-portfolio",
        icon: Briefcase,
        iconBoxCls: "bg-indigo-50 text-indigo-600",
      },
      {
        title: "Payouts",
        description:
          "Payout dashboard, withdrawal journal, and one-click income sync.",
        href: "/features/payouts",
        icon: Wallet,
        iconBoxCls: "bg-teal-50 text-teal-600",
      },
      {
        title: "Lifetime Ledger",
        description:
          "Track USD income, transactions, health receipts, gym, and trips.",
        href: "/features/lifetime-ledger",
        icon: FileText,
        iconBoxCls: "bg-emerald-50 text-emerald-600",
      },
    ],
  },
  {
    heading: "TOOLS & CRYPTO",
    items: [
      {
        title: "Position Calculator",
        description:
          "Exact lot size from account balance, risk %, and stop-loss pips.",
        href: "/features/position-calculator",
        icon: Calculator,
        iconBoxCls: "bg-slate-100 text-slate-700",
      },
      {
        title: "Crypto Portfolio",
        description:
          "Live CoinGecko spot prices, cost basis, and unrealized P&L.",
        href: "/features/crypto-portfolio",
        icon: Coins,
        iconBoxCls: "bg-amber-50 text-amber-600",
      },
      {
        title: "Economic Calendar",
        description:
          "Live Myfxbook macro events filtered by currency and impact.",
        href: "/features/economic-calendar",
        icon: Sparkles,
        iconBoxCls: "bg-sky-50 text-sky-600",
      },
    ],
  },
];

export function FeaturesMenu({
  isAuthenticated: _isAuthenticated,
}: {
  isAuthenticated?: boolean;
}) {
  void _isAuthenticated;
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-[#0f1728] ${
          open ? "text-[#0f1728]" : ""
        }`}
      >
        <span>Features</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="fixed inset-x-0 top-[74px] z-50 mx-auto w-[min(980px,calc(100vw-2rem))] rounded-[20px] border border-slate-200/90 bg-white/98 p-6 shadow-[0_28px_70px_-18px_rgba(15,23,42,0.22)] backdrop-blur-xl">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURE_COLUMNS.map((col) => (
              <div key={col.heading}>
                <p className="mb-3.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  {col.heading}
                </p>
                <div className="space-y-2.5">
                  {col.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        aria-disabled="true"
                        className="flex cursor-not-allowed select-none items-start gap-3 rounded-xl p-2 -mx-2 opacity-80"
                      >
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/60 shadow-2xs ${item.iconBoxCls}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-[13px] font-bold text-[#0f1728]">
                              {item.title}
                            </p>
                            <Lock
                              className="h-3 w-3 shrink-0 text-slate-400"
                              aria-hidden="true"
                            />
                          </div>
                          <p className="mt-0.5 text-[11.5px] leading-snug text-slate-500">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-slate-100 pt-4 text-[12.5px] font-medium text-slate-400">
            <span className="inline-flex cursor-not-allowed select-none items-center gap-1.5">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Economic Calendar
            </span>
            <span className="inline-flex cursor-not-allowed select-none items-center gap-1.5">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Lifetime Ledger
            </span>
            <span className="inline-flex cursor-not-allowed select-none items-center gap-1.5">
              <Lock className="h-3 w-3" aria-hidden="true" />
              How it Works
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
