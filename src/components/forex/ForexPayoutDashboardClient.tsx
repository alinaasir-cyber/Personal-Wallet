"use client";

import { useMemo, useState } from "react";
import {
  Award,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { SerializedForexPayout } from "@/lib/forex-queries";
import { formatDateShort, formatUsd } from "@/lib/format";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatCompactMoney(amount: number): string {
  const hasCents = Math.abs(Math.abs(amount) - Math.round(Math.abs(amount))) >= 0.005;
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  })}`;
}

export function ForexPayoutDashboardClient({
  payouts,
  sessionDateLabel,
}: {
  payouts: SerializedForexPayout[];
  sessionDateLabel: string;
}) {
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  const validPayouts = payouts.filter(
    (p) => p.status === "PAID" || p.status === "APPROVED"
  );
  const lifetimePayout = validPayouts.reduce((s, p) => s + p.traderShare, 0);
  const avgPayout =
    validPayouts.length > 0 ? lifetimePayout / validPayouts.length : 0;
  const largestPayout =
    validPayouts.length > 0
      ? Math.max(...validPayouts.map((p) => p.traderShare))
      : 0;

  const byFirm = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of payouts) {
      if (p.status !== "PAID" && p.status !== "APPROVED") continue;
      map.set(p.propFirm, (map.get(p.propFirm) ?? 0) + p.traderShare);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [payouts]);

  const mostProfitableFirm = byFirm[0]?.[0] ?? "N/A";
  const activeMonths = new Set(
    validPayouts.map((p) => p.payoutDate.slice(0, 7))
  ).size;
  const payoutsPerMonth =
    activeMonths > 0 ? (validPayouts.length / activeMonths).toFixed(1) : "0";

  const pendingCount = payouts.filter((p) => p.status === "PENDING").length;
  const decidedCount = payouts.filter((p) => p.status !== "PENDING").length;
  const approvedCount = payouts.filter(
    (p) => p.status === "PAID" || p.status === "APPROVED"
  ).length;
  const approvalRate =
    decidedCount > 0 ? Math.round((approvedCount / decidedCount) * 100) : 0;

  // Monthly payouts for calYear
  const monthlyData = SHORT_MONTHS.map((label, idx) => {
    const prefix = `${calYear}-${String(idx + 1).padStart(2, "0")}`;
    const total = validPayouts
      .filter((p) => p.payoutDate.startsWith(prefix))
      .reduce((s, p) => s + p.traderShare, 0);
    return { label, total };
  });
  const maxMonthly = Math.max(...monthlyData.map((m) => m.total), 1);

  // Calendar days (SUN-SAT)
  const dayPayoutMap = useMemo(() => {
    const map = new Map<string, SerializedForexPayout[]>();
    for (const p of payouts) {
      const k = p.payoutDate.slice(0, 10);
      const list = map.get(k) ?? [];
      list.push(p);
      map.set(k, list);
    }
    return map;
  }, [payouts]);

  const firstOfMonth = new Date(calYear, calMonth, 1);
  const startDayOfWeek = firstOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;

  const selectedDayRecords = selectedDayKey
    ? dayPayoutMap.get(selectedDayKey) ?? []
    : [];

  const moveMonth = (delta: number) => {
    const d = new Date(calYear, calMonth + delta, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <header className="payout-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/80 bg-gradient-to-r from-[#effaf7] via-white to-[#eef1ff] px-5 py-3.5">
        <div>
          <h1 className="text-[17px] font-extrabold tracking-[-0.02em] text-[#0f1728]">
            Payout Dashboard
          </h1>
          <p className="mt-0.5 text-[12.5px] font-medium text-slate-400">
            Track requests, payout rhythm, and prop firm performance.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.08)]">
          <CalendarIcon className="h-4 w-4 text-[#0ec493]" aria-hidden="true" />
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.06em] text-slate-400">
              SESSION DATE
            </p>
            <p className="text-[13px] font-bold text-[#0f1728]">{sessionDateLabel}</p>
          </div>
        </div>
      </header>

      {/* 5 Pastel KPI Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <article className="payout-card rounded-2xl border border-[#cef1e6] bg-gradient-to-b from-[#d8f7ee] via-[#f2fcf9] to-white p-4 hover:border-[#7ee2c4]">
          <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
            <DollarSign className="h-3.5 w-3.5 text-[#0ec493]" strokeWidth={2.3} aria-hidden="true" />
            <span>Lifetime Payout</span>
          </p>
          <p className="mt-2.5 text-[24px] font-extrabold tracking-[-0.025em] text-[#0f1728] tabular-nums">
            {formatCompactMoney(lifetimePayout)}
          </p>
        </article>

        <article className="payout-card rounded-2xl border border-[#d5f5e9] bg-gradient-to-b from-[#e3f9f2] via-[#f5f7ff] to-white p-4 hover:border-[#a7f3d0]">
          <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
            <TrendingUp className="h-3.5 w-3.5 text-[#10b981]" strokeWidth={2.3} aria-hidden="true" />
            <span>Average Payout</span>
          </p>
          <p className="mt-2.5 text-[24px] font-extrabold tracking-[-0.025em] text-[#0f1728] tabular-nums">
            {formatCompactMoney(avgPayout)}
          </p>
        </article>

        <article className="payout-card rounded-2xl border border-[#f8e1ba] bg-gradient-to-b from-[#feeed4] via-[#fffaf0] to-white p-4 hover:border-[#fcd34d]">
          <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
            <Trophy className="h-3.5 w-3.5 text-[#f59e0b]" strokeWidth={2.2} aria-hidden="true" />
            <span>Largest Payout</span>
          </p>
          <p className="mt-2.5 text-[24px] font-extrabold tracking-[-0.025em] text-[#0f1728] tabular-nums">
            {formatCompactMoney(largestPayout)}
          </p>
        </article>

        <article className="payout-card rounded-2xl border border-[#d6f0cb] bg-gradient-to-b from-[#e4f9da] via-[#f5fcf1] to-white p-4 hover:border-[#86efac]">
          <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
            <Award className="h-3.5 w-3.5 text-[#22c55e]" strokeWidth={2.2} aria-hidden="true" />
            <span>Most Profitable Firm</span>
          </p>
          <p className="mt-2.5 truncate text-[22px] font-extrabold tracking-[-0.025em] text-[#0f1728]">
            {mostProfitableFirm}
          </p>
        </article>

        <article className="payout-card rounded-2xl border border-[#e3dbfc] bg-gradient-to-b from-[#ede8ff] via-[#f8f6ff] to-white p-4 hover:border-[#c4b5fd]">
          <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
            <CalendarIcon className="h-3.5 w-3.5 text-[#8b5cf6]" strokeWidth={2.2} aria-hidden="true" />
            <span>Payouts/Month</span>
          </p>
          <p className="mt-2.5 text-[24px] font-extrabold tracking-[-0.025em] text-[#0f1728] tabular-nums">
            {payoutsPerMonth}
          </p>
        </article>
      </section>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="payout-card rounded-2xl border border-[#f5e3c2] bg-gradient-to-b from-[#ffefcf] via-[#fffaf2] to-white p-5 hover:border-[#fcd34d]">
          <h2 className="text-[14px] font-extrabold tracking-[-0.01em] text-[#0f1728]">
            Monthly Payouts
          </h2>
          {validPayouts.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-[12.5px] font-medium text-slate-400">
              No data yet
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-6 items-end gap-2 sm:grid-cols-12">
              {monthlyData.map((m) => (
                <div key={m.label} className="flex flex-col items-center gap-1.5">
                  <div className="flex h-36 w-full items-end rounded-lg bg-amber-100/50 p-1">
                    <div
                      className="w-full rounded bg-gradient-to-t from-[#f59e0b] to-[#fbbf24] transition-all"
                      style={{
                        height: `${
                          m.total > 0 ? Math.max((m.total / maxMonthly) * 100, 10) : 3
                        }%`,
                      }}
                      title={`${m.label}: ${formatUsd(m.total)}`}
                    />
                  </div>
                  <span className="text-[10.5px] font-semibold text-slate-400">
                    {m.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="payout-card rounded-2xl border border-[#d6f0cc] bg-gradient-to-b from-[#e0f8d8] via-[#f4fcf1] to-white p-5 hover:border-[#86efac]">
          <h2 className="text-[14px] font-extrabold tracking-[-0.01em] text-[#0f1728]">
            Payouts by Firm
          </h2>
          {byFirm.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-[12.5px] font-medium text-slate-400">
              No data yet
            </div>
          ) : (
            <div className="mt-5 space-y-3.5">
              {byFirm.map(([firm, amt]) => {
                const pct =
                  lifetimePayout > 0 ? Math.round((amt / lifetimePayout) * 100) : 0;
                return (
                  <div key={firm} className="space-y-1.5">
                    <div className="flex justify-between text-[12.5px] font-bold text-[#0f1728]">
                      <span>{firm}</span>
                      <span className="tabular-nums text-[#0c9c74]">
                        {formatUsd(amt)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-emerald-100/70">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#12d6a0] to-[#22c55e] transition-all"
                        style={{ width: `${Math.max(pct, 4)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Calendar + Day Details */}
      <div className="grid gap-4 lg:grid-cols-[1fr_210px]">
        <section className="payout-card overflow-hidden rounded-2xl border border-[#c9efe7] bg-gradient-to-b from-[#cbf6ef] via-[#effcf9] to-white p-5 hover:border-[#7ee2c4]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[14.5px] font-extrabold tracking-[-0.01em] text-[#0f1728]">
              {MONTH_NAMES[calMonth]} {calYear}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                aria-label="Previous month"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-600 transition-colors hover:bg-slate-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalYear(now.getFullYear());
                  setCalMonth(now.getMonth());
                }}
                className="rounded-lg border border-slate-200/80 bg-white px-3 py-1 text-[11.5px] font-bold text-[#0f1728] transition-colors hover:bg-slate-50"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                aria-label="Next month"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-600 transition-colors hover:bg-slate-50"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[10.5px] font-bold uppercase tracking-[0.05em] text-slate-500">
            {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: startDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-[52px]" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateKey = `${calYear}-${String(calMonth + 1).padStart(
                2,
                "0"
              )}-${String(dayNum).padStart(2, "0")}`;
              const dayRecords = dayPayoutMap.get(dateKey) ?? [];
              const daySum = dayRecords.reduce((s, r) => s + r.traderShare, 0);
              const isToday = dateKey === todayKey;
              const isSelected = dateKey === selectedDayKey;
              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDayKey(dateKey)}
                  className={`h-[52px] rounded-xl border p-1.5 text-left transition-all ${
                    isSelected
                      ? "border-[#10b981] bg-[#e6ecff] shadow-xs"
                      : isToday
                        ? "border-[#c7d2fe] bg-[#eef1ff]"
                        : "border-transparent bg-transparent hover:border-[#bceee0] hover:bg-white/65"
                  }`}
                >
                  <div
                    className={`text-[11px] font-bold ${
                      isToday || isSelected ? "text-[#4f46e5]" : "text-slate-600"
                    }`}
                  >
                    {dayNum}
                  </div>
                  {dayRecords.length > 0 ? (
                    <div className="mt-1 truncate text-[10px] font-extrabold text-[#0c9c74] tabular-nums">
                      {formatCompactMoney(daySum)}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        <section className="payout-card rounded-2xl border border-[#cef1e6] bg-gradient-to-b from-[#d8f7ee] via-[#f2fcf9] to-white p-4 hover:border-[#7ee2c4]">
          <h2 className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-[#0f1728]">
            <CalendarIcon className="h-3.5 w-3.5 text-[#0ec493]" aria-hidden="true" />
            <span>Day Details</span>
          </h2>
          {!selectedDayKey || selectedDayRecords.length === 0 ? (
            <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">
              Click any day with records to view details here.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              <p className="text-[11px] font-bold text-slate-500">
                {formatDateShort(`${selectedDayKey}T12:00:00Z`)}
              </p>
              {selectedDayRecords.map((r) => (
                <div
                  key={r.id}
                  className="space-y-1 rounded-xl border border-[#bceee0] bg-white/85 p-2.5 text-[11.5px]"
                >
                  <div className="flex items-center justify-between gap-2 font-bold text-[#0f1728]">
                    <span className="truncate">{r.propFirm}</span>
                    <span className="shrink-0 tabular-nums text-[#0c9c74]">
                      {formatUsd(r.traderShare)}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-slate-500">
                    {r.accountName} · {r.status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Lower Summary Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="payout-card rounded-2xl border border-[#e3dbfc] bg-gradient-to-b from-[#ebe6ff] via-[#f6f4ff] to-white p-5 hover:border-[#c4b5fd]">
          <h2 className="inline-flex items-center gap-2 text-[14px] font-extrabold tracking-[-0.01em] text-[#0f1728]">
            <TrendingUp className="h-4 w-4 text-[#8b5cf6]" aria-hidden="true" />
            <span>Income Distribution by Firm</span>
          </h2>
          {byFirm.length === 0 ? (
            <div className="flex h-36 items-center justify-center text-[12.5px] font-medium text-slate-400">
              No firm data yet
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {byFirm.map(([firm, amt]) => {
                const pct =
                  lifetimePayout > 0 ? Math.round((amt / lifetimePayout) * 100) : 0;
                return (
                  <div
                    key={firm}
                    className="flex items-center justify-between rounded-xl border border-[#e5dffc] bg-white/80 px-3.5 py-2.5 text-[12.5px]"
                  >
                    <span className="font-bold text-[#0f1728]">{firm}</span>
                    <span className="font-extrabold tabular-nums text-[#6d28d9]">
                      {formatUsd(amt)} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="payout-card-accent rounded-2xl bg-gradient-to-r from-[#4b7bfa] via-[#5e85fb] to-[#34d399] p-5 text-white">
          <div>
            <h2 className="text-[15.5px] font-extrabold tracking-[-0.015em] text-white">
              Performance Summary
            </h2>
            <p className="mt-0.5 text-[12px] text-white/80">
              Your proprietary trading performance over the entire tracked history.
            </p>
          </div>
          <dl className="mt-5 divide-y divide-white/20 text-[13px]">
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-medium text-white/90">Total Withdrawals Processed</dt>
              <dd className="text-[14px] font-extrabold tabular-nums text-white">
                {approvedCount}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-medium text-white/90">Pending Requests</dt>
              <dd className="text-[14px] font-extrabold tabular-nums text-white">
                {pendingCount}
              </dd>
            </div>
            <div className="flex items-center justify-between pt-2.5">
              <dt className="font-medium text-white/90">Overall Win Rate (Approval)</dt>
              <dd className="text-[14px] font-extrabold tabular-nums text-white">
                {approvalRate}%
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Recent Activity */}
      <section className="payout-card overflow-hidden rounded-2xl border border-[#cef1e6] bg-gradient-to-b from-[#d1f7ee] via-[#f2fcf9] to-white hover:border-[#7ee2c4]">
        <div className="px-5 pt-4 pb-2">
          <h2 className="text-[14px] font-extrabold tracking-[-0.01em] text-[#0f1728]">
            Recent Activity
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[#d9f3ec] text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                <th className="px-5 py-2.5">Date</th>
                <th className="px-4 py-2.5">Prop Firm</th>
                <th className="px-4 py-2.5">Account</th>
                <th className="px-4 py-2.5">Amount</th>
                <th className="px-5 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {payouts.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-[12.5px] font-medium text-slate-400"
                  >
                    No payouts yet.
                  </td>
                </tr>
              ) : (
                payouts.slice(0, 8).map((p) => (
                  <tr
                    key={p.id}
                    className="border-t border-slate-100/80 transition-colors hover:bg-white/60"
                  >
                    <td className="px-5 py-3 text-slate-600">
                      {formatDateShort(p.payoutDate)}
                    </td>
                    <th scope="row" className="px-4 py-3 font-bold text-[#0f1728]">
                      {p.propFirm}
                    </th>
                    <td className="px-4 py-3 text-slate-600">{p.accountName}</td>
                    <td className="px-4 py-3 font-bold tabular-nums text-[#0c9c74]">
                      {formatUsd(p.traderShare)}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          p.status === "PAID"
                            ? "bg-[#dff8f0] text-[#0c9c74]"
                            : p.status === "APPROVED"
                              ? "bg-[#e8efff] text-[#5b74e8]"
                              : p.status === "DENIED"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
