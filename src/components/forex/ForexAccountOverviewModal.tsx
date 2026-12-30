"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Target,
  TrendingUp,
} from "lucide-react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import type {
  SerializedAccountOverviewTrade,
  SerializedForexAccount,
  SerializedForexPayout,
} from "@/lib/forex-queries";
import { formatUsd } from "@/lib/format";

type RangeFilter = "all" | "30d" | "7d" | "month";

const DAYS_PER_PAGE = 5;

function formatSignedCurrency(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = formatUsd(abs);
  return amount < 0 ? `-${formatted}` : formatted;
}

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

function getDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getAccountTypeLabel(accountType: SerializedForexAccount["accountType"]): string {
  if (accountType === "PROP_CHALLENGE") return "Prop";
  if (accountType === "TRIAL") return "Trial";
  return "Real";
}

function getStatusPillClass(status: string): string {
  if (status === "Breached") {
    return "border border-rose-200 bg-rose-50 text-rose-700";
  }
  if (status === "Inactive") {
    return "border border-slate-200 bg-slate-100 text-slate-600";
  }
  return "border border-[#bceee0] bg-[#e3f9f2] text-[#0c9c74]";
}

function formatAxisUsd(amount: number): string {
  const abs = Math.abs(amount);
  const rounded = Math.round(abs);
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${rounded.toLocaleString("en-US")}`;
}

function formatDayShort(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
  }).format(new Date(y, m - 1, d));
}

function computeNiceTicks(minVal: number, maxVal: number) {
  const rawMin = Math.min(0, minVal);
  const rawMax = Math.max(0, maxVal);
  const rawSpan = Math.max(rawMax - rawMin, 40);
  const roughStep = rawSpan / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  let niceNorm = 10;
  if (normalized <= 1) niceNorm = 1;
  else if (normalized <= 1.5) niceNorm = 1.5;
  else if (normalized <= 2) niceNorm = 2;
  else if (normalized <= 2.5) niceNorm = 2.5;
  else if (normalized <= 5) niceNorm = 5;
  const step = niceNorm * magnitude;
  const niceMin = Math.floor(rawMin / step) * step;
  const niceMax = Math.max(niceMin + step * 4, Math.ceil(rawMax / step) * step);
  const actualStep = (niceMax - niceMin) / 4;
  return {
    min: niceMin,
    max: niceMax,
    ticks: [0, 1, 2, 3, 4].map((i) => niceMin + actualStep * i),
  };
}

function CumulativePnlChart({
  points,
  mask,
}: {
  points: { label: string; axisLabel: string; cumulative: number }[];
  mask: (val: string) => string;
}) {
  const series = [
    { label: "Start", axisLabel: "Start", cumulative: 0 },
    ...points,
  ];

  const width = 760;
  const height = 225;
  const padLeft = 58;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const values = series.map((p) => p.cumulative);
  const { min: yMin, max: yMax, ticks } = computeNiceTicks(
    Math.min(...values),
    Math.max(...values)
  );
  const ySpan = yMax - yMin || 1;

  const toX = (idx: number) =>
    padLeft + (idx / Math.max(series.length - 1, 1)) * plotW;
  const toY = (val: number) =>
    padTop + ((yMax - val) / ySpan) * plotH;

  const lineCoords = series.map((p, i) => ({
    x: toX(i),
    y: toY(p.cumulative),
    label: p.label,
    axisLabel: p.axisLabel,
    cumulative: p.cumulative,
  }));

  const linePath = lineCoords
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");

  const zeroY = toY(0);
  const areaPath = `${linePath} L${lineCoords[lineCoords.length - 1].x.toFixed(
    1
  )},${zeroY.toFixed(1)} L${lineCoords[0].x.toFixed(1)},${zeroY.toFixed(1)} Z`;

  const isPositive = (series[series.length - 1]?.cumulative ?? 0) >= 0;
  const strokeColor = isPositive ? "#4c6ef5" : "#e11d48";

  // Pick evenly spaced x-axis labels without crowding
  const maxLabels = 6;
  const stepIdx = Math.max(1, Math.ceil((lineCoords.length - 1) / (maxLabels - 1)));
  const labelIndices = new Set<number>([0, lineCoords.length - 1]);
  for (let i = stepIdx; i < lineCoords.length - 1; i += stepIdx) {
    labelIndices.add(i);
  }

  return (
    <div className="mt-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[215px] w-full overflow-visible"
        role="img"
        aria-label="Cumulative trading P&L chart"
      >
        <defs>
          <linearGradient id="acctPnlAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={strokeColor}
              stopOpacity="0.18"
            />
            <stop
              offset="100%"
              stopColor={strokeColor}
              stopOpacity="0.01"
            />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines + Y-axis labels */}
        {ticks.map((tick) => {
          const y = toY(tick);
          const isZero = Math.abs(tick) < 0.001;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={isZero ? "#cbd5e1" : "#edf1f7"}
                strokeDasharray={isZero ? "4 4" : undefined}
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fill="#94a3b8"
                fontSize="11.5"
                fontWeight="500"
              >
                {mask(formatAxisUsd(tick))}
              </text>
            </g>
          );
        })}

        {/* Area fill */}
        <path d={areaPath} fill="url(#acctPnlAreaFill)" />

        {/* Trend line */}
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {lineCoords.map((pt, idx) => {
          const isEdge = idx === 0 || idx === lineCoords.length - 1;
          return (
            <circle
              key={`${pt.label}-${idx}`}
              cx={pt.x}
              cy={pt.y}
              r={isEdge ? "3.2" : "2.6"}
              fill={isEdge ? strokeColor : "#ffffff"}
              stroke={strokeColor}
              strokeWidth={isEdge ? "1.5" : "2"}
            >
              <title>
                {pt.label}: {mask(formatSignedCurrency(pt.cumulative))}
              </title>
            </circle>
          );
        })}

        {/* X-axis labels */}
        {lineCoords.map((pt, idx) => {
          if (!labelIndices.has(idx)) return null;
          const anchor =
            idx === 0
              ? "start"
              : idx === lineCoords.length - 1
                ? "end"
                : "middle";
          return (
            <text
              key={`x-${pt.label}-${idx}`}
              x={pt.x}
              y={height - 6}
              textAnchor={anchor}
              fill="#94a3b8"
              fontSize="11.5"
              fontWeight="500"
            >
              {pt.axisLabel}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

export function ForexAccountOverviewModal({
  account,
  trades,
  payouts,
  nowIso,
  hideBalances,
  onClose,
}: {
  account: SerializedForexAccount | null;
  trades: SerializedAccountOverviewTrade[];
  payouts: SerializedForexPayout[];
  nowIso: string;
  hideBalances: boolean;
  onClose: () => void;
}) {
  const [rangeFilter, setRangeFilter] = useState<RangeFilter>("all");
  const [summaryPage, setSummaryPage] = useState(0);

  const mask = (val: string) => (hideBalances ? "••••••" : val);

  const handleClose = () => {
    setRangeFilter("all");
    setSummaryPage(0);
    onClose();
  };

  const data = useMemo(() => {
    if (!account) return null;

    const now = new Date(nowIso);
    const accountTrades = trades.filter((t) => t.accountIds.includes(account.id));
    const accountPayouts = payouts.filter((p) => p.accountId === account.id);

    const paidApprovedPayouts = accountPayouts
      .filter((p) => p.status === "PAID" || p.status === "APPROVED")
      .reduce((sum, p) => sum + p.payoutAmount, 0);

    const filteredTrades = accountTrades.filter((t) => {
      if (rangeFilter === "all") return true;
      const td = new Date(t.tradedAt);
      if (Number.isNaN(td.getTime())) return true;
      if (rangeFilter === "7d") {
        return now.getTime() - td.getTime() <= 7 * 24 * 60 * 60 * 1000;
      }
      if (rangeFilter === "30d") {
        return now.getTime() - td.getTime() <= 30 * 24 * 60 * 60 * 1000;
      }
      return (
        td.getFullYear() === now.getFullYear() &&
        td.getMonth() === now.getMonth()
      );
    });

    const closedTrades = filteredTrades.filter((t) => t.status !== "ACTIVE");
    const openTradesCount = filteredTrades.length - closedTrades.length;

    const winTrades = closedTrades.filter((t) => t.status === "WIN");
    const lossTrades = closedTrades.filter((t) => t.status === "LOSS");
    const beTrades = closedTrades.filter((t) => t.status === "BE");

    const grossProfit = closedTrades
      .filter((t) => t.pnlUsd > 0)
      .reduce((sum, t) => sum + t.pnlUsd, 0);
    const grossLossAbs = closedTrades
      .filter((t) => t.pnlUsd < 0)
      .reduce((sum, t) => sum + Math.abs(t.pnlUsd), 0);
    const netTradingPnl = closedTrades.reduce((sum, t) => sum + t.pnlUsd, 0);

    const winLossTotal = winTrades.length + lossTrades.length;
    const winRatePct =
      winLossTotal > 0 ? (winTrades.length / winLossTotal) * 100 : null;

    const profitFactor =
      grossLossAbs > 0
        ? grossProfit / grossLossAbs
        : grossProfit > 0
          ? Infinity
          : null;

    const avgWin =
      winTrades.length > 0
        ? winTrades.reduce((s, t) => s + t.pnlUsd, 0) / winTrades.length
        : null;
    const avgLoss =
      lossTrades.length > 0
        ? lossTrades.reduce((s, t) => s + t.pnlUsd, 0) / lossTrades.length
        : null;
    const expectancy =
      closedTrades.length > 0 ? netTradingPnl / closedTrades.length : null;

    const bestTrade =
      closedTrades.length > 0
        ? Math.max(...closedTrades.map((t) => t.pnlUsd))
        : null;
    const worstTrade =
      closedTrades.length > 0
        ? Math.min(...closedTrades.map((t) => t.pnlUsd))
        : null;

    // Group closed trades by date for Daily Summary and Daily Max Drawdown
    const byDayMap = new Map<
      string,
      {
        dateKey: string;
        trades: number;
        wins: number;
        losses: number;
        be: number;
        pnlUsd: number;
      }
    >();

    for (const t of closedTrades) {
      const key = getDateKey(t.tradedAt);
      const entry = byDayMap.get(key) ?? {
        dateKey: key,
        trades: 0,
        wins: 0,
        losses: 0,
        be: 0,
        pnlUsd: 0,
      };
      entry.trades += 1;
      if (t.status === "WIN") entry.wins += 1;
      else if (t.status === "LOSS") entry.losses += 1;
      else if (t.status === "BE") entry.be += 1;
      entry.pnlUsd += t.pnlUsd;
      byDayMap.set(key, entry);
    }

    const dailySummaryDesc = Array.from(byDayMap.values()).sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey)
    );
    const worstDailyPnl = dailySummaryDesc.reduce(
      (min, d) => Math.min(min, d.pnlUsd),
      0
    );
    const dailyMaxDrawdown = worstDailyPnl < 0 ? worstDailyPnl : 0;

    // Cumulative P&L chart grouped chronologically by trading day
    const dailyChrono = [...dailySummaryDesc].sort((a, b) =>
      a.dateKey.localeCompare(b.dateKey)
    );
    let running = 0;
    const chartPoints = dailyChrono.map((day) => {
      running += day.pnlUsd;
      return {
        label: formatDayLabel(day.dateKey),
        axisLabel: formatDayShort(day.dateKey),
        cumulative: running,
      };
    });

    const goalUsd =
      account.targetPct && account.targetPct > 0
        ? (account.startingBalance * account.targetPct) / 100
        : null;
    const goalRemaining =
      goalUsd !== null ? Math.max(0, goalUsd - account.currentPhasePnlUsd) : null;
    const goalProgressPct =
      goalUsd !== null && goalUsd > 0
        ? Math.min(100, Math.max(0, (account.currentPhasePnlUsd / goalUsd) * 100))
        : null;

    return {
      accountTrades,
      accountPayouts,
      paidApprovedPayouts,
      filteredTrades,
      closedTrades,
      openTradesCount,
      wins: winTrades.length,
      losses: lossTrades.length,
      be: beTrades.length,
      grossProfit,
      grossLossAbs,
      netTradingPnl,
      winRatePct,
      profitFactor,
      avgWin,
      avgLoss,
      expectancy,
      bestTrade,
      worstTrade,
      dailySummaryDesc,
      dailyMaxDrawdown,
      chartPoints,
      goalUsd,
      goalRemaining,
      goalProgressPct,
    };
  }, [account, trades, payouts, nowIso, rangeFilter]);

  const totalPages = data
    ? Math.max(1, Math.ceil(data.dailySummaryDesc.length / DAYS_PER_PAGE))
    : 1;
  const safePage = Math.min(summaryPage, totalPages - 1);
  const visibleDays = data
    ? data.dailySummaryDesc.slice(
        safePage * DAYS_PER_PAGE,
        safePage * DAYS_PER_PAGE + DAYS_PER_PAGE
      )
    : [];

  return (
    <ModalDialog
      open={Boolean(account)}
      onClose={handleClose}
      maxWidthClass="forex-account-overview-dialog"
      title={
        account && data ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
                  Account Overview
                </p>
                <p className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-[#0f1728]">
                  {account.name}
                </p>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>
                    Opened {formatDateShort(account.createdAt)} · Starting size{" "}
                    {mask(formatUsd(account.startingBalance))}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 pt-4 sm:pt-5">
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {getAccountTypeLabel(account.accountType)}
                </span>
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${getStatusPillClass(
                    account.status
                  )}`}
                >
                  {account.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1 sm:grid-cols-4">
              <div>
                <p className="text-[11.5px] font-medium text-slate-500">
                  Current balance
                </p>
                <p className="mt-1 text-[20px] font-extrabold tracking-[-0.02em] text-[#0f1728] tabular-nums">
                  {mask(formatUsd(account.currentEquityUsd))}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-slate-500">
                  {account.status === "Funded"
                    ? "Net account P&L"
                    : "Current phase P&L"}
                </p>
                <p
                  className={`mt-1 text-[20px] font-extrabold tracking-[-0.02em] tabular-nums ${
                    account.currentPhasePnlUsd > 0
                      ? "text-[#0c9c74]"
                      : account.currentPhasePnlUsd < 0
                        ? "text-rose-600"
                        : "text-[#0f1728]"
                  }`}
                >
                  {mask(formatSignedCurrency(account.currentPhasePnlUsd))}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-slate-500">
                  Recorded trades
                </p>
                <p className="mt-1 text-[20px] font-extrabold tracking-[-0.02em] text-[#0f1728] tabular-nums">
                  {data.accountTrades.length}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-slate-500">
                  Paid / approved payouts
                </p>
                <p className="mt-1 text-[20px] font-extrabold tracking-[-0.02em] text-[#0f1728] tabular-nums">
                  {mask(formatUsd(data.paidApprovedPayouts))}
                </p>
              </div>
            </div>
          </div>
        ) : (
          "Account Overview"
        )
      }
    >
      {account && data ? (
        <div className="space-y-4">
          {/* Profit goal */}
          {data.goalUsd !== null &&
          data.goalRemaining !== null &&
          data.goalProgressPct !== null ? (
            <section className="forex-overview-card p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[#0f1728]">
                  <Target className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>Profit goal</span>
                </p>
                <span className="text-[12.5px] font-semibold text-slate-500 tabular-nums">
                  {account.targetPct}%
                </span>
              </div>
              <p className="mt-3 text-[20px] font-extrabold tracking-[-0.02em] text-[#0f1728] tabular-nums">
                {data.goalRemaining <= 0 ? (
                  <span className="text-[#0c9c74]">Target reached</span>
                ) : (
                  <>
                    {mask(formatUsd(data.goalRemaining))}{" "}
                    <span className="text-[13px] font-medium text-slate-400">
                      remaining
                    </span>
                  </>
                )}
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#12d6a0] to-[#10b981] transition-all"
                  style={{ width: `${data.goalProgressPct}%` }}
                />
              </div>
              <p className="mt-2.5 text-[12px] text-slate-400">
                {data.goalProgressPct.toFixed(1)}% of {mask(formatUsd(data.goalUsd))} ·
                current phase recorded P&amp;L
              </p>
            </section>
          ) : null}

          {/* Configured loss allowance */}
          {account.drawdownAllowedPct && account.drawdownAllowedPct > 0 ? (
            <section className="forex-overview-card p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[#0f1728]">
                  <ArrowDownRight
                    className="h-4 w-4 text-slate-600"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>Configured loss allowance</span>
                </p>
                <span className="text-[12.5px] font-semibold text-slate-500 tabular-nums">
                  {account.drawdownAllowedPct}%
                </span>
              </div>
              <p className="mt-3 text-[20px] font-extrabold tracking-[-0.02em] text-[#0f1728] tabular-nums">
                {mask(
                  formatUsd(
                    (account.startingBalance * account.drawdownAllowedPct) / 100
                  )
                )}
              </p>
              <p className="mt-2.5 text-[12px] text-slate-400">
                Your saved percentage of the starting size. Live broker limits are not tracked.
              </p>
            </section>
          ) : null}

          {/* Recorded trading P&L */}
          <section className="forex-overview-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="inline-flex items-center gap-2 text-[18px] font-extrabold tracking-[-0.02em] text-[#0f1728]">
                  <TrendingUp className="h-4 w-4 text-slate-600" aria-hidden="true" />
                  <span>Recorded trading P&amp;L</span>
                </h2>
                <p className="mt-1 text-[12.5px] text-slate-400">
                  Closed journal trades / all phases / before payouts
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-slate-500">
                <span>Show</span>
                <select
                  value={rangeFilter}
                  onChange={(e) => {
                    setRangeFilter(e.target.value as RangeFilter);
                    setSummaryPage(0);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0f1728] focus:border-[#12d6a0] focus:outline-none focus:ring-2 focus:ring-[#12d6a0]/20"
                >
                  <option value="all">All trading days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="7d">Last 7 days</option>
                  <option value="month">This month</option>
                </select>
              </label>
            </div>

            <div className="mt-4 flex flex-wrap gap-6">
              <div>
                <p className="text-[11.5px] font-medium text-slate-400">
                  Net trading P&amp;L
                </p>
                <p
                  className={`mt-1 text-[16px] font-extrabold tabular-nums ${
                    data.netTradingPnl > 0
                      ? "text-[#0c9c74]"
                      : data.netTradingPnl < 0
                        ? "text-rose-600"
                        : "text-[#0f1728]"
                  }`}
                >
                  {mask(
                    data.netTradingPnl > 0
                      ? `+${formatUsd(data.netTradingPnl)}`
                      : formatSignedCurrency(data.netTradingPnl)
                  )}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-slate-400">
                  Gross profit
                </p>
                <p className="mt-1 text-[16px] font-extrabold text-[#0c9c74] tabular-nums">
                  {mask(formatUsd(data.grossProfit))}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-slate-400">
                  Gross loss
                </p>
                <p className="mt-1 text-[16px] font-extrabold text-rose-600 tabular-nums">
                  {mask(`-${formatUsd(data.grossLossAbs)}`)}
                </p>
              </div>
            </div>

            {data.chartPoints.length === 0 ? (
              <div className="mt-6 flex flex-col items-center justify-center rounded-2xl py-12 text-center">
                <TrendingUp className="h-5 w-5 text-slate-400" aria-hidden="true" />
                <p className="mt-2.5 text-[13px] font-medium text-slate-400">
                  Record a trade outcome to start your performance chart.
                </p>
              </div>
            ) : (
              <CumulativePnlChart points={data.chartPoints} mask={mask} />
            )}
          </section>

          {/* Win rate + 8 KPI mini cards */}
          <section className="grid gap-3 lg:grid-cols-[260px_1fr]">
            <div className="forex-overview-card flex flex-col justify-between p-5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-[13.5px] font-bold text-[#0f1728]">Win rate</h2>
                <span className="text-[10.5px] font-medium text-slate-400">
                  Wins / wins + losses
                </span>
              </div>
              <p className="mt-3 text-[34px] font-extrabold leading-none tracking-[-0.03em] text-[#0f1728] tabular-nums">
                {data.winRatePct !== null
                  ? `${data.winRatePct.toFixed(1)}%`
                  : "N/A"}
              </p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#12d6a0] to-[#10b981] transition-all"
                  style={{ width: `${data.winRatePct ?? 0}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11.5px] font-medium text-slate-500">
                <span>{data.wins} wins</span>
                <span>{data.be} breakeven</span>
                <span>{data.losses} losses</span>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-400">
                {data.openTradesCount} without an outcome /{" "}
                {data.dailySummaryDesc.length} trading days
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  label: "Profit factor",
                  value:
                    data.profitFactor === null
                      ? "N/A"
                      : data.profitFactor === Infinity
                        ? "∞"
                        : data.profitFactor.toFixed(2),
                },
                {
                  label: "Average win",
                  value:
                    data.avgWin === null ? "N/A" : mask(formatUsd(data.avgWin)),
                },
                {
                  label: "Average loss",
                  value:
                    data.avgLoss === null
                      ? "N/A"
                      : mask(formatSignedCurrency(data.avgLoss)),
                },
                {
                  label: "Expectancy",
                  value:
                    data.expectancy === null
                      ? "N/A"
                      : mask(formatSignedCurrency(data.expectancy)),
                },
                {
                  label: "Best trade",
                  value:
                    data.bestTrade === null
                      ? "N/A"
                      : mask(formatSignedCurrency(data.bestTrade)),
                },
                {
                  label: "Worst trade",
                  value:
                    data.worstTrade === null
                      ? "N/A"
                      : mask(formatSignedCurrency(data.worstTrade)),
                },
                {
                  label: "Daily max drawdown",
                  value: mask(formatSignedCurrency(data.dailyMaxDrawdown)),
                },
                {
                  label: "Closed trades",
                  value: String(data.closedTrades.length),
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="forex-overview-card flex flex-col justify-between p-4"
                >
                  <p className="text-[11.5px] font-medium text-slate-400">
                    {stat.label}
                  </p>
                  <p className="mt-3 text-[16px] font-extrabold text-[#0f1728] tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Daily summary */}
          <section className="forex-overview-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-extrabold tracking-[-0.02em] text-[#0f1728]">
                  Daily summary
                </h2>
                <p className="mt-0.5 text-[12.5px] text-slate-400">
                  Closed journal trades grouped by recorded trade date
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-medium text-slate-400">
                  {data.dailySummaryDesc.length}{" "}
                  {data.dailySummaryDesc.length === 1 ? "day" : "days"}
                </span>
                <button
                  type="button"
                  aria-label="Previous daily summary page"
                  disabled={safePage === 0}
                  onClick={() => setSummaryPage((p) => Math.max(0, p - 1))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next daily summary page"
                  disabled={safePage >= totalPages - 1}
                  onClick={() =>
                    setSummaryPage((p) => Math.min(totalPages - 1, p + 1))
                  }
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {visibleDays.length === 0 ? (
              <p className="py-10 text-center text-[13px] font-medium text-slate-400">
                Your daily summary will appear after you record dated trade outcomes.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {visibleDays.map((day) => (
                  <div
                    key={day.dateKey}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-[#0f1728]">
                        {formatDayLabel(day.dateKey)}
                      </span>
                      <span className="text-[12px] text-slate-400">
                        {day.trades} {day.trades === 1 ? "trade" : "trades"} ·{" "}
                        {day.wins}W / {day.be}BE / {day.losses}L
                      </span>
                    </div>
                    <span
                      className={`font-bold tabular-nums ${
                        day.pnlUsd > 0
                          ? "text-[#0c9c74]"
                          : day.pnlUsd < 0
                            ? "text-rose-600"
                            : "text-slate-600"
                      }`}
                    >
                      {mask(formatSignedCurrency(day.pnlUsd))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Trade history */}
          <section className="forex-overview-card p-5">
            {data.filteredTrades.length === 0 ? (
              <p className="py-5 text-center text-[13px] font-medium text-slate-400">
                No trade history found for {account.name}.
              </p>
            ) : (
              <div className="space-y-3">
                <h2 className="text-[16px] font-extrabold tracking-[-0.02em] text-[#0f1728]">
                  Trade history ({data.filteredTrades.length})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-400">
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Pair</th>
                        <th className="py-2 pr-3">Side</th>
                        <th className="py-2 pr-3">Outcome</th>
                        <th className="py-2 pr-3">Grade</th>
                        <th className="py-2 text-right">P&amp;L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.filteredTrades.map((t) => (
                        <tr key={t.id}>
                          <td className="py-2.5 pr-3 text-slate-500">
                            {formatDateShort(t.tradedAt)}
                          </td>
                          <td className="py-2.5 pr-3 font-bold text-[#0f1728]">
                            {t.symbol}
                          </td>
                          <td className="py-2.5 pr-3 font-semibold text-slate-600">
                            {t.direction}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                t.status === "WIN"
                                  ? "bg-[#dff8f0] text-[#0c9c74]"
                                  : t.status === "LOSS"
                                    ? "bg-rose-50 text-rose-700"
                                    : t.status === "BE"
                                      ? "bg-amber-50 text-amber-800"
                                      : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {t.status}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 font-semibold text-slate-600">
                            {t.grade || "—"}
                          </td>
                          <td
                            className={`py-2.5 text-right font-bold tabular-nums ${
                              t.pnlUsd > 0
                                ? "text-[#0c9c74]"
                                : t.pnlUsd < 0
                                  ? "text-rose-600"
                                  : "text-slate-600"
                            }`}
                          >
                            {mask(formatSignedCurrency(t.pnlUsd))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Payouts */}
          <section className="forex-overview-card p-5">
            {data.accountPayouts.length === 0 ? (
              <div className="flex items-center gap-3 py-4">
                <DollarSign
                  className="h-5 w-5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <p className="flex-1 text-center text-[13px] font-medium text-slate-400">
                  No payouts found for {account.name}.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <h2 className="inline-flex items-center gap-1.5 text-[16px] font-extrabold tracking-[-0.02em] text-[#0f1728]">
                  <DollarSign className="h-4 w-4 text-[#0c9c74]" aria-hidden="true" />
                  <span>Payouts ({data.accountPayouts.length})</span>
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-400">
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Amount</th>
                        <th className="py-2 pr-3">Your Share</th>
                        <th className="py-2 pr-3">Method</th>
                        <th className="py-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.accountPayouts.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 pr-3 text-slate-500">
                            {formatDateShort(p.payoutDate)}
                          </td>
                          <td className="py-2.5 pr-3 font-bold text-[#0f1728] tabular-nums">
                            {mask(formatUsd(p.payoutAmount))}
                          </td>
                          <td className="py-2.5 pr-3 font-semibold text-[#0c9c74] tabular-nums">
                            {mask(formatUsd(p.traderShare))}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600">
                            {p.paymentMethod}
                          </td>
                          <td className="py-2.5 text-right">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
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
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </ModalDialog>
  );
}
