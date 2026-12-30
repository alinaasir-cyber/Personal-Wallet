"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  BookOpen,
  Briefcase,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Landmark,
  PenLine,
  ShieldCheck,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  SerializedForexAccount,
  SerializedForexPayout,
  SerializedForexTrade,
} from "@/lib/forex-queries";
import { formatUsd } from "@/lib/format";

interface RiskPlanSummary {
  maxLossUsd: number | null;
  maxTrades: number | null;
  onlyTakeRule: string | null;
}

interface ForexDashboardClientProps {
  firstName: string;
  isAnalyticsView: boolean;
  sessionDateLabel: string;
  todayKey: string;
  accounts: SerializedForexAccount[];
  trades: SerializedForexTrade[];
  payouts: SerializedForexPayout[];
  journalEntriesCount: number;
  riskPlan: RiskPlanSummary;
}

function formatCompactUsd(amount: number): string {
  if (Math.abs(amount - Math.round(amount)) < 0.005) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  }
  return formatUsd(amount);
}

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

function formatDayMonthShort(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(new Date(y, m - 1, d));
}

function computeBalanceTicks(minVal: number, maxVal: number) {
  const rawSpan = Math.max(maxVal - minVal, 200);
  const roughStep = rawSpan / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  let niceNorm = 10;
  if (normalized <= 1) niceNorm = 1;
  else if (normalized <= 2) niceNorm = 2;
  else if (normalized <= 2.5) niceNorm = 2.5;
  else if (normalized <= 5) niceNorm = 5;
  const step = niceNorm * magnitude;
  const niceMin = Math.floor(minVal / step) * step;
  const niceMax = Math.max(niceMin + step * 4, Math.ceil(maxVal / step) * step);
  const count = Math.round((niceMax - niceMin) / step);
  const ticks: number[] = [];
  for (let i = 0; i <= Math.min(count, 6); i += 1) {
    ticks.push(niceMin + step * i);
  }
  return {
    min: ticks[0],
    max: ticks[ticks.length - 1],
    ticks,
  };
}

function BalanceAreaChart({
  points,
  isPositive,
  mask,
}: {
  points: { dateKey: string; label: string; value: number }[];
  isPositive: boolean;
  mask: (val: string) => string;
}) {
  const width = 960;
  const height = 215;
  const padLeft = 62;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const values = points.map((p) => p.value);
  const { min: yMin, max: yMax, ticks } = computeBalanceTicks(
    Math.min(...values),
    Math.max(...values)
  );
  const ySpan = yMax - yMin || 1;

  const toX = (idx: number) =>
    points.length <= 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (points.length - 1)) * plotW;
  const toY = (val: number) => padTop + ((yMax - val) / ySpan) * plotH;

  const coords = points.map((p, i) => ({
    ...p,
    x: toX(i),
    y: toY(p.value),
  }));

  const linePath = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");

  const baselineY = padTop + plotH;
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(
    1
  )},${baselineY.toFixed(1)} L${coords[0].x.toFixed(1)},${baselineY.toFixed(
    1
  )} Z`;

  const strokeColor = isPositive ? "#10b981" : "#e11d48";

  // Pick up to 6 evenly spaced X-axis labels
  const labelIndices = new Set<number>([0, coords.length - 1]);
  if (coords.length > 2) {
    const stepIdx = Math.max(1, Math.ceil((coords.length - 1) / 5));
    for (let i = stepIdx; i < coords.length - 1; i += stepIdx) {
      labelIndices.add(i);
    }
  }

  return (
    <div className="mt-3 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[210px] w-full min-w-[540px]"
        role="img"
        aria-label="Account balance chart derived from trades"
      >
        <defs>
          <linearGradient id="dashBalanceFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e9eef5"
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
                {mask(`$${Math.round(tick).toLocaleString("en-US")}`)}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#dashBalanceFill)" />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((pt, idx) => (
          <circle
            key={`${pt.dateKey}-${idx}`}
            cx={pt.x}
            cy={pt.y}
            r="4"
            fill="transparent"
            stroke="transparent"
          >
            <title>
              {pt.label}: {mask(formatUsd(pt.value))}
            </title>
          </circle>
        ))}

        {coords.map((pt, idx) => {
          if (!labelIndices.has(idx)) return null;
          const anchor =
            idx === 0
              ? "start"
              : idx === coords.length - 1
                ? "end"
                : "middle";
          return (
            <text
              key={`xlabel-${pt.dateKey}-${idx}`}
              x={pt.x}
              y={height - 8}
              textAnchor={anchor}
              fill="#64748b"
              fontSize="11.5"
              fontWeight="500"
            >
              {pt.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

export function ForexDashboardClient({
  firstName,
  isAnalyticsView,
  sessionDateLabel,
  todayKey,
  accounts,
  trades,
  payouts,
  journalEntriesCount,
  riskPlan,
}: ForexDashboardClientProps) {
  const [dataMode, setDataMode] = useState<"LIVE" | "BACKTEST">("LIVE");
  const [rangeFilter, setRangeFilter] = useState<"30D" | "60D" | "90D" | "ALL">("30D");
  const [hideBalances, setHideBalances] = useState(false);

  const [nowTs] = useState(() => Date.now());
  const [currentYear] = useState(() => new Date().getFullYear());
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth()); // 0-11
  const [showWeekends, setShowWeekends] = useState(false);

  const [equityRange, setEquityRange] = useState<"1M" | "3M" | "6M" | "YTD" | "1Y" | "ALL">("ALL");

  const mask = (val: string) => (hideBalances ? "••••••" : val);

  const matchingAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      const isChallengeOrTrial =
        acc.accountType === "TRIAL" ||
        (acc.accountType === "PROP_CHALLENGE" && acc.status !== "Funded");
      return !isChallengeOrTrial;
    });
  }, [accounts]);

  const matchingAccountIds = useMemo(
    () => new Set(matchingAccounts.map((a) => a.id)),
    [matchingAccounts]
  );

  const filteredTrades = useMemo(() => {
    const cutoff =
      rangeFilter === "ALL"
        ? null
        : nowTs - Number(rangeFilter.replace("D", "")) * 24 * 60 * 60 * 1000;

    return trades.filter((t) => {
      if (t.dataMode !== dataMode) return false;
      if (cutoff && new Date(t.tradedAt).getTime() < cutoff) return false;
      if (t.accountIds.length > 0) {
        return t.accountIds.some((id) => matchingAccountIds.has(id));
      }
      return true;
    });
  }, [trades, dataMode, rangeFilter, matchingAccountIds, nowTs]);

  const totalTrades = filteredTrades.length;
  const wonTrades = filteredTrades.filter((t) => t.status === "WIN").length;
  const closedTrades = filteredTrades.filter((t) => t.status !== "ACTIVE").length;
  const winRate = closedTrades > 0 ? Math.round((wonTrades / closedTrades) * 100) : 0;
  const netPnl = filteredTrades.reduce((s, t) => s + t.pnlUsd, 0);

  const avgRR = useMemo(() => {
    if (filteredTrades.length === 0) return "1:0.0";
    const sum = filteredTrades.reduce(
      (s, t) => s + (t.slPips > 0 ? t.tpPips / t.slPips : 0),
      0
    );
    return `1:${(sum / filteredTrades.length).toFixed(1)}`;
  }, [filteredTrades]);

  const fundedCount = matchingAccounts.filter(
    (a) => a.accountType === "REAL" || a.status === "Funded"
  ).length;
  const breachedCount = matchingAccounts.filter((a) => a.status === "Breached").length;
  const accountCapital = matchingAccounts
    .filter((a) => a.status !== "Breached" && a.status !== "Inactive")
    .reduce((s, a) => s + a.startingBalance, 0);

  const paidPayouts = payouts
    .filter((p) => p.status === "PAID" || p.status === "APPROVED")
    .reduce((s, p) => s + p.traderShare, 0);
  const pendingPayoutsCount = payouts.filter((p) => p.status === "PENDING").length;

  // Smart Conditional Risk Banner calculation for today
  const todayTrades = trades.filter(
    (t) => t.tradedAt.slice(0, 10) === todayKey && t.dataMode === "LIVE"
  );
  const todayPnl = todayTrades.reduce((s, t) => s + t.pnlUsd, 0);
  const hasRiskPlan =
    riskPlan.maxLossUsd !== null ||
    riskPlan.maxTrades !== null ||
    Boolean(riskPlan.onlyTakeRule);
  const lossLimitBreached =
    riskPlan.maxLossUsd !== null &&
    riskPlan.maxLossUsd > 0 &&
    todayPnl <= -riskPlan.maxLossUsd;
  const tradeLimitReached =
    riskPlan.maxTrades !== null &&
    riskPlan.maxTrades > 0 &&
    todayTrades.length >= riskPlan.maxTrades;
  const riskAlertTriggered = lossLimitBreached || tradeLimitReached;

  // Monthly Calendar matrix
  const modeTrades = useMemo(
    () => trades.filter((t) => t.dataMode === dataMode),
    [trades, dataMode]
  );

  const dayMap = useMemo(() => {
    const map = new Map<string, { pnl: number; count: number; wins: number; losses: number }>();
    for (const t of modeTrades) {
      const key = t.tradedAt.slice(0, 10);
      const cur = map.get(key) ?? { pnl: 0, count: 0, wins: 0, losses: 0 };
      cur.pnl += t.pnlUsd;
      cur.count += 1;
      if (t.status === "WIN") cur.wins += 1;
      if (t.status === "LOSS") cur.losses += 1;
      map.set(key, cur);
    }
    return map;
  }, [modeTrades]);

  const calendarWeeks = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const gridStart = new Date(calYear, calMonth, 1 - startOffset);

    const weeks: {
      weekNum: number;
      days: { dateKey: string; dayNum: number; inMonth: boolean; isWeekend: boolean }[];
      weekPnl: number;
    }[] = [];

    for (let w = 0; w < 6; w++) {
      const days: { dateKey: string; dayNum: number; inMonth: boolean; isWeekend: boolean }[] = [];
      let weekPnl = 0;
      let anyInMonth = false;

      for (let d = 0; d < 7; d++) {
        const cellDate = new Date(
          gridStart.getFullYear(),
          gridStart.getMonth(),
          gridStart.getDate() + w * 7 + d
        );
        const dateKey = `${cellDate.getFullYear()}-${String(
          cellDate.getMonth() + 1
        ).padStart(2, "0")}-${String(cellDate.getDate()).padStart(2, "0")}`;
        const inMonth = cellDate.getMonth() === calMonth;
        if (inMonth) anyInMonth = true;
        const isWeekend = d >= 5;
        if (inMonth) {
          weekPnl += dayMap.get(dateKey)?.pnl ?? 0;
        }
        days.push({ dateKey, dayNum: cellDate.getDate(), inMonth, isWeekend });
      }

      if (!anyInMonth && w >= 4) break;
      weeks.push({ weekNum: w + 1, days, weekPnl });
    }
    return weeks;
  }, [calYear, calMonth, dayMap]);

  const monthKeyPrefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;
  const monthTrades = modeTrades.filter((t) => t.tradedAt.startsWith(monthKeyPrefix));
  const monthTotalPnl = monthTrades.reduce((s, t) => s + t.pnlUsd, 0);
  const monthActiveDays = new Set(monthTrades.map((t) => t.tradedAt.slice(0, 10))).size;
  const monthWins = monthTrades.filter((t) => t.status === "WIN").length;
  const monthLosses = monthTrades.filter((t) => t.status === "LOSS").length;

  // Yearly Overview Matrix (Dashboard)
  const yearlyOverviewRows = useMemo(() => {
    const yearsSet = new Set<number>([calYear]);
    for (const t of modeTrades) {
      const y = Number(t.tradedAt.slice(0, 4));
      if (Number.isFinite(y) && y > 1900) yearsSet.add(y);
    }
    const years = Array.from(yearsSet).sort((a, b) => b - a);
    const baseCap = accountCapital > 0 ? accountCapital : 0;

    return years.map((year) => {
      const months = SHORT_MONTHS.map((label, mIdx) => {
        const prefix = `${year}-${String(mIdx + 1).padStart(2, "0")}`;
        const bucket = modeTrades.filter((t) => t.tradedAt.startsWith(prefix));
        const pnl = bucket.reduce((s, t) => s + t.pnlUsd, 0);
        const count = bucket.length;
        const pct = baseCap > 0 ? (pnl / baseCap) * 100 : 0;
        return { label, pnl, count, pct };
      });
      const ytdPnl = months.reduce((s, m) => s + m.pnl, 0);
      const ytdCount = months.reduce((s, m) => s + m.count, 0);
      const ytdPct = baseCap > 0 ? (ytdPnl / baseCap) * 100 : 0;
      return {
        year,
        months,
        ytd: { pnl: ytdPnl, count: ytdCount, pct: ytdPct },
      };
    });
  }, [modeTrades, calYear, accountCapital]);

  const formatSignedWholeUsd = (amount: number) => {
    const abs = Math.abs(amount);
    const hasCents = Math.abs(abs - Math.round(abs)) >= 0.005;
    const formatted = abs.toLocaleString("en-US", {
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: hasCents ? 2 : 0,
    });
    if (amount > 0) return `+$${formatted}`;
    if (amount < 0) return `-$${formatted}`;
    return `$${formatted}`;
  };

  const formatSignedOnePct = (pct: number) => {
    const sign = pct > 0 ? "+" : pct < 0 ? "-" : "";
    return `${sign}${Math.abs(pct).toFixed(1)}%`;
  };

  // Dashboard Account Balance Series (daily ending balance)
  const dashboardBalance = useMemo(() => {
    const base = accountCapital;
    const ordered = [...modeTrades].sort(
      (a, b) => new Date(a.tradedAt).getTime() - new Date(b.tradedAt).getTime()
    );
    const cutoffTs =
      equityRange === "1M"
        ? nowTs - 30 * 86400_000
        : equityRange === "3M"
          ? nowTs - 90 * 86400_000
          : equityRange === "6M"
            ? nowTs - 180 * 86400_000
            : equityRange === "1Y"
              ? nowTs - 365 * 86400_000
              : equityRange === "YTD"
                ? new Date(currentYear, 0, 1).getTime()
                : 0;

    let runningBefore = base;
    const dailyMap = new Map<string, number>();
    let running = base;

    for (const t of ordered) {
      const ts = new Date(t.tradedAt).getTime();
      if (ts < cutoffTs) {
        runningBefore += t.pnlUsd;
        running = runningBefore;
        continue;
      }
      running += t.pnlUsd;
      const dateKey = t.tradedAt.slice(0, 10);
      dailyMap.set(dateKey, running);
    }

    const dailyPoints = Array.from(dailyMap.entries()).map(([dateKey, value]) => ({
      dateKey,
      label: formatDayMonthShort(dateKey),
      value,
    }));

    if (dailyPoints.length === 0) {
      return { points: [], delta: 0 };
    }

    // Ensure a starting anchor point so the trend line always draws smoothly
    const firstKey = dailyPoints[0].dateKey;
    const [fy, fm, fd] = firstKey.split("-").map(Number);
    const prevDate = new Date(fy, (fm || 1) - 1, (fd || 1) - 1);
    const prevKey = `${prevDate.getFullYear()}-${String(
      prevDate.getMonth() + 1
    ).padStart(2, "0")}-${String(prevDate.getDate()).padStart(2, "0")}`;

    const points = [
      {
        dateKey: prevKey,
        label: formatDayMonthShort(prevKey),
        value: runningBefore,
      },
      ...dailyPoints,
    ];

    const delta = points[points.length - 1].value - runningBefore;
    return { points, delta };
  }, [modeTrades, accountCapital, equityRange, nowTs, currentYear]);

  const rangeLabel =
    rangeFilter === "ALL" ? "All time" : `Last ${rangeFilter.toLowerCase()}`;

  const kpiCards = [
    {
      label: "Trades taken",
      value: String(totalTrades),
      sub: `${wonTrades} W · ${
        filteredTrades.filter((t) => t.status === "LOSS").length
      } L · ${rangeLabel}`,
      href: "/forex/journal",
      cls: "forex-kpi-card forex-kpi-teal hover:border-[#2fb69d]/50",
      icon: BookOpen,
      iconCls: "forex-kpi-badge-teal",
    },
    {
      label: "Win rate",
      value: `${winRate}%`,
      sub: "Based on outcomes",
      href: "/forex/journal",
      cls: "forex-kpi-card forex-kpi-blue hover:border-[#567ef1]/50",
      icon: Target,
      iconCls: "forex-kpi-badge-blue",
    },
    {
      label: dataMode === "LIVE" ? "Net P&L" : "Backtest P&L",
      value: mask(formatUsd(netPnl)),
      valueCls:
        netPnl > 0
          ? "text-emerald-600 dark:text-emerald-400"
          : netPnl < 0
            ? "text-rose-600 dark:text-rose-400"
            : "forex-kpi-sub",
      sub: `Avg R:R ${avgRR}`,
      href: "#pnl-calendar",
      cls: "forex-kpi-card forex-kpi-amber hover:border-[#f0ae39]/50",
      icon: TrendingUp,
      iconCls: "forex-kpi-badge-amber",
    },
    {
      label: "Accounts",
      value: String(matchingAccounts.length),
      sub: `${fundedCount} funded · ${breachedCount} breached`,
      href: "/forex/accounts",
      cls: "forex-kpi-card forex-kpi-lime hover:border-[#7ac236]/50",
      icon: Briefcase,
      iconCls: "forex-kpi-badge-lime",
    },
    {
      label: "Account capital",
      value: mask(formatCompactUsd(accountCapital)),
      sub: "Starting balance · active",
      href: "/forex/accounts",
      cls: "forex-kpi-card forex-kpi-teal hover:border-[#2fb69d]/50",
      icon: Landmark,
      iconCls: "forex-kpi-badge-teal",
    },
    {
      label: "Payouts received",
      value: mask(formatCompactUsd(paidPayouts)),
      sub:
        pendingPayoutsCount > 0
          ? `${pendingPayoutsCount} pending request(s)`
          : "Nothing pending",
      href: "/forex/payouts",
      cls: "forex-kpi-card forex-kpi-blue hover:border-[#567ef1]/50",
      icon: Banknote,
      iconCls: "forex-kpi-badge-blue",
    },
    {
      label: "Journal entries",
      value: String(journalEntriesCount),
      sub: `Daily journal · ${rangeLabel}`,
      href: "/forex/routine?view=entries",
      cls: "forex-kpi-card forex-kpi-amber hover:border-[#f0ae39]/50",
      icon: PenLine,
      iconCls: "forex-kpi-badge-amber",
    },
  ];

  const moveMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  return (
    <div className="forex-dashboard space-y-3.5">
      {/* Header Bar */}
      <header className="pf-card-hover flex flex-wrap items-center justify-between gap-3 border px-4 py-2.5 sm:px-5">
        <div>
          <h1 className="font-sans text-[16.32px] leading-[1.2] font-extrabold tracking-tight text-[#0f1728]">
            {isAnalyticsView ? "Analytics Center" : `Welcome back, ${firstName} 👋`}
          </h1>
          <p className="mt-0.5 font-sans text-[13.12px] leading-[1.6] font-normal text-[#0f1728]/50">
            {isAnalyticsView
              ? "Break down performance by setup, session, and behavioral pattern."
              : "Here's your trading performance at a glance."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live vs Backtest Switch */}
          <div
            role="radiogroup"
            aria-label="Data mode"
            className="inline-flex items-center gap-[2px] rounded-full border border-[#0f172a]/[0.08] bg-[#0f172a]/[0.04] p-[3px]"
          >
            <button
              type="button"
              role="radio"
              aria-checked={dataMode === "LIVE"}
              onClick={() => setDataMode("LIVE")}
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-sans text-[12.8px] font-bold transition-all ${
                dataMode === "LIVE"
                  ? "bg-white/85 text-[#0f1728] shadow-[inset_0_0_0_1px_rgba(15,23,42,0.14)]"
                  : "text-[#0f1728]/72 hover:text-[#0f1728]"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
              Live
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={dataMode === "BACKTEST"}
              onClick={() => setDataMode("BACKTEST")}
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-sans text-[12.8px] font-bold transition-all ${
                dataMode === "BACKTEST"
                  ? "bg-white/85 text-[#0f1728] shadow-[inset_0_0_0_1px_rgba(15,23,42,0.14)]"
                  : "text-[#0f1728]/72 hover:text-[#0f1728]"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#10b981]" />
              Backtest
            </button>
          </div>

          {/* Session Date Card */}
          <div className="flex items-center gap-2 rounded-xl border border-[#0f172a]/[0.08] bg-white/80 px-3 py-1.5">
            <CalendarIcon className="h-4 w-4 shrink-0 text-[#12d6a0]" />
            <div>
              <p className="font-sans text-[10.88px] leading-[1.4] font-bold uppercase tracking-[0.08em] text-[#0f1728]/50">
                SESSION DATE
              </p>
              <p className="font-sans text-[13.44px] leading-[1.45] font-bold text-[#0f1728]">
                {sessionDateLabel}
              </p>
            </div>
          </div>
        </div>
      </header>

      {isAnalyticsView ? null : (
      <>
      {/* Smart Conditional Risk Plan Banner */}
      {hasRiskPlan ? (
        <div
          role={riskAlertTriggered ? "alert" : "status"}
          className={`pf-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
            riskAlertTriggered
              ? "border-rose-500/40 bg-gradient-to-r from-rose-600 to-red-700 text-white"
              : "border-emerald-500/25 bg-emerald-500/8 text-[var(--foreground)]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {riskAlertTriggered ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            )}
            <span className="font-medium">
              {riskAlertTriggered
                ? "Daily risk limit reached — protect your capital and step away from the charts."
                : `Risk Plan Today: ${
                    riskPlan.maxLossUsd !== null
                      ? `Max Loss ${mask(formatUsd(riskPlan.maxLossUsd))} · `
                      : ""
                  }${
                    riskPlan.maxTrades !== null
                      ? `Trades ${todayTrades.length}/${riskPlan.maxTrades}`
                      : `Trades today: ${todayTrades.length}`
                  }${riskPlan.onlyTakeRule ? ` · Rule: ${riskPlan.onlyTakeRule}` : ""}`}
            </span>
          </div>
          <Link
            href="/forex/routine?view=routines"
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
              riskAlertTriggered
                ? "bg-white text-rose-700 hover:bg-rose-50"
                : "border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
            }`}
          >
            Risk Plan
          </Link>
        </div>
      ) : null}

      {/* Date Range & Balance Visibility Bar */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <div
          role="radiogroup"
          aria-label="Date range"
          className="inline-flex items-center gap-[2px] rounded-xl border border-[#0f172a]/[0.08] bg-[#0f172a]/[0.04] p-[3px]"
        >
          {(["30D", "60D", "90D", "ALL"] as const).map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={rangeFilter === r}
              onClick={() => setRangeFilter(r)}
              className={`rounded-[9px] px-3 py-1 font-sans text-[12.8px] font-bold transition-all ${
                rangeFilter === r
                  ? "bg-white/90 text-[#0f1728] shadow-[0_18px_40px_rgba(15,23,42,0.08)]"
                  : "text-[#0f1728]/72 hover:text-[#0f1728]"
              }`}
            >
              {r === "ALL" ? "All" : r}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setHideBalances((prev) => !prev)}
          aria-pressed={hideBalances}
          aria-label={hideBalances ? "Show balances" : "Hide balances"}
          title={hideBalances ? "Show balances" : "Hide balances"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#0f172a]/[0.08] bg-white/80 text-[#0f1728]/72 transition-colors hover:text-[#0f1728]"
        >
          {hideBalances ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* 7 Clickable Pastel KPI Cards (Single Horizontal Row) */}
      <section
        aria-label="Forex performance summary"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7"
      >
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className={`${card.cls} pf-card-hover flex flex-col justify-between rounded-2xl border p-3.5 min-w-0`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.iconCls}`}
                >
                  <Icon className="h-[15px] w-[15px]" />
                </span>
                <p className="forex-kpi-title truncate font-sans text-[11.84px] leading-[1.6] font-bold">
                  {card.label}
                </p>
              </div>
              <p
                className={`mt-2.5 font-sans text-[21.6px] leading-[1.2] font-extrabold tracking-[-0.02em] tabular-nums ${
                  "valueCls" in card && card.valueCls
                    ? card.valueCls
                    : "forex-kpi-value"
                }`}
              >
                {card.value}
              </p>
              <p className="forex-kpi-sub mt-1.5 font-sans text-[11.52px] leading-[1.6] font-medium truncate">
                {card.sub}
              </p>
            </Link>
          );
        })}
      </section>

      {/* Monthly P&L Calendar */}
      <section
        id="pnl-calendar"
        className="forex-glass-card border p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => moveMonth(-1)}
              aria-label="Previous month"
              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] border border-[#0f172a]/[0.08] bg-white/80 text-[#0f1728]/72 hover:text-[#0f1728]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="min-w-36 text-center font-sans text-[16.8px] leading-[1.6] font-extrabold text-[#0f1728]">
              {MONTH_NAMES[calMonth]} {calYear}
            </h2>
            <button
              type="button"
              onClick={() => moveMonth(1)}
              aria-label="Next month"
              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] border border-[#0f172a]/[0.08] bg-white/80 text-[#0f1728]/72 hover:text-[#0f1728]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowWeekends((s) => !s)}
              aria-pressed={showWeekends}
              className={`rounded-full border px-3.5 py-1.5 font-sans text-[12.8px] font-bold transition-all ${
                showWeekends
                  ? "border-transparent bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_55%,#34d399_100%)] text-white"
                  : "border-[#0f172a]/[0.08] bg-white/80 text-[#0f1728]/72 hover:text-[#0f1728]"
              }`}
            >
              Weekends
            </button>
            <button
              type="button"
              onClick={() => {
                const today = new Date();
                setCalYear(today.getFullYear());
                setCalMonth(today.getMonth());
              }}
              className="rounded-full border border-[#0f172a]/[0.08] bg-white/80 px-3.5 py-1.5 font-sans text-[12.8px] font-bold text-[#0f1728]/72 hover:text-[#0f1728]"
            >
              Today
            </button>
          </div>
        </div>

        {monthTrades.length === 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#0f172a]/[0.08] bg-[#0f172a]/[0.04] px-4 py-2.5 text-[13.6px]">
            <span className="flex items-center gap-2 text-[#0f1728]/72">
              <CalendarIcon className="h-3.5 w-3.5" />
              No trades in {MONTH_NAMES[calMonth]}
              {dataMode === "BACKTEST" ? " (BACKTEST)" : ""}
            </span>
            <Link
              href="/forex/journal"
              className="rounded-full border border-[#0f172a]/[0.08] bg-white/80 px-3.5 py-1.5 font-sans text-[12.8px] font-bold text-[#0f1728]/72 hover:text-emerald-600"
            >
              + Log a trade
            </Link>
          </div>
        ) : null}

        <div className="mt-4 overflow-x-auto">
          <div
            className={`grid gap-2 min-w-[640px] ${
              showWeekends ? "grid-cols-8" : "grid-cols-6"
            }`}
          >
            {["MON", "TUE", "WED", "THU", "FRI", ...(showWeekends ? ["SAT", "SUN"] : []), "WEEK"].map(
              (col) => (
                <div
                  key={col}
                  className="text-center font-sans text-[11.2px] leading-[1.6] font-bold uppercase tracking-[0.05em] text-[#0f1728]/50 pb-1"
                >
                  {col}
                </div>
              )
            )}

            {calendarWeeks.map((week) => (
              <div key={week.weekNum} className="contents">
                {week.days
                  .filter((d) => showWeekends || !d.isWeekend)
                  .map((d) => {
                    const stats = dayMap.get(d.dateKey);
                    const isToday = d.dateKey === todayKey;
                    const bgClass = !d.inMonth
                      ? "bg-[#0f172a]/[0.04] opacity-60"
                      : stats && stats.pnl > 0
                        ? "bg-emerald-500/12 border-emerald-500/30"
                        : stats && stats.pnl < 0
                          ? "bg-rose-500/12 border-rose-500/30"
                          : "bg-white/80";
                    return (
                      <div
                        key={d.dateKey}
                        className={`min-h-[68px] rounded-xl border border-[#0f172a]/[0.08] p-2.5 transition-colors ${
                          isToday
                            ? "shadow-[inset_0_0_0_1px_rgba(16,185,129,0.45)]"
                            : ""
                        } ${bgClass}`}
                      >
                        <div className="flex items-center justify-between text-[11.52px]">
                          <span className="font-semibold text-[#0f1728]/50">
                            {d.dayNum}
                          </span>
                          {stats ? (
                            <span className="text-[10px] text-[#0f1728]/50">
                              {stats.count}t
                            </span>
                          ) : null}
                        </div>
                        {stats ? (
                          <div className="mt-2 font-sans text-xs font-extrabold tabular-nums">
                            <span
                              className={
                                stats.pnl >= 0
                                  ? "text-emerald-600"
                                  : "text-rose-600"
                              }
                            >
                              {mask(formatUsd(stats.pnl))}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}

                {/* Weekly Summary Cell */}
                <div className="min-h-[68px] rounded-xl border border-[#0f172a]/[0.08] bg-[linear-gradient(135deg,rgba(16,185,129,0.1),rgba(18,214,160,0.08))] p-2.5 flex flex-col justify-between">
                  <span className="font-sans text-[11.2px] font-bold tracking-[0.04em] uppercase text-[#0f1728]/50">
                    WEEK {week.weekNum}
                  </span>
                  <span
                    className={`font-sans text-[16px] font-extrabold tabular-nums ${
                      week.weekPnl > 0
                        ? "text-emerald-600"
                        : week.weekPnl < 0
                          ? "text-rose-600"
                          : "text-[#0f1728]/50"
                    }`}
                  >
                    {week.weekPnl === 0 ? "—" : mask(formatUsd(week.weekPnl))}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Month Footer */}
        <div className="mt-4 flex items-center justify-between rounded-xl border border-[#0f172a]/[0.08] bg-[#0f172a]/[0.04] px-4 py-2.5">
          <span className="font-sans text-[12.8px]">
            <strong className="font-bold text-[#0f1728]/72">
              Month total
            </strong>{" "}
            <span className="font-medium text-[#0f1728]/50">
              · {monthActiveDays}d · {monthWins}W {monthLosses}L
            </span>
          </span>
          <span
            className={`font-sans text-[16px] font-extrabold tabular-nums ${
              monthTotalPnl > 0
                ? "text-emerald-600"
                : monthTotalPnl < 0
                  ? "text-rose-600"
                  : "text-[#0f1728]/50"
            }`}
          >
            {mask(formatUsd(monthTotalPnl))}
          </span>
        </div>
      </section>

      {/* Yearly Overview & Account Balance (Dashboard) */}
      <div
        id="forex-analytics"
        className="forex-analytics-print scroll-mt-6 space-y-4"
      >
        <section className="forex-glass-card pf-card-hover rounded-3xl border p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-sans text-[16px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
              Yearly overview
              </h2>
              <span className="font-sans text-[11.5px] font-medium text-[#0f1728]/50">
                % of starting capital (trade P&amp;L, excl. payouts)
              </span>
            </div>

            <div className="mt-4 overflow-x-auto pb-1">
              <div className="min-w-[920px] space-y-2.5">
                <div className="grid grid-cols-[64px_repeat(13,minmax(62px,1fr))] items-center gap-2 text-center text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                  <div>YEAR</div>
                  {SHORT_MONTHS.map((m) => (
                    <div key={m}>{m.toUpperCase()}</div>
                  ))}
                  <div>YTD</div>
                </div>

                {yearlyOverviewRows.map((row) => {
                  const renderCell = (
                    key: string,
                    cell: { pnl: number; count: number; pct: number }
                  ) => {
                    if (cell.count === 0) {
                      return (
                        <div
                          key={key}
                          className="flex min-h-[68px] items-center justify-center rounded-xl bg-[#f1f3f6]/90 text-[13px] font-medium text-slate-400"
                        >
                          —
                        </div>
                      );
                    }
                    const isPos = cell.pnl > 0;
                    const isNeg = cell.pnl < 0;
                    const tileCls = isPos
                      ? "bg-[#cef3e7] text-[#099268]"
                      : isNeg
                        ? "bg-rose-100/85 text-rose-700"
                        : "bg-slate-200/75 text-slate-700";
                    const pctCls = isPos
                      ? "text-[#0ca678]"
                      : isNeg
                        ? "text-rose-600"
                        : "text-slate-600";
                    return (
                      <div
                        key={key}
                        className={`flex min-h-[68px] flex-col items-center justify-center rounded-xl px-1.5 py-2 text-center transition-transform hover:-translate-y-[1px] ${tileCls}`}
                      >
                        <span className="font-sans text-[12.5px] font-extrabold leading-tight tabular-nums">
                          {mask(formatSignedWholeUsd(cell.pnl))}
                        </span>
                        <span
                          className={`mt-0.5 font-sans text-[10.5px] font-semibold leading-tight tabular-nums ${pctCls}`}
                        >
                          {formatSignedOnePct(cell.pct)}
                        </span>
                        <span className="mt-0.5 font-sans text-[10px] font-medium leading-tight text-slate-600/80">
                          {cell.count} {cell.count === 1 ? "trade" : "trades"}
                        </span>
                      </div>
                    );
                  };

                  return (
                    <div
                      key={row.year}
                      className="grid grid-cols-[64px_repeat(13,minmax(62px,1fr))] items-center gap-2"
                    >
                      <div className="text-center font-sans text-[13px] font-extrabold text-[#0f1728] tabular-nums">
                        {row.year}
                      </div>
                      {row.months.map((m) =>
                        renderCell(`${row.year}-${m.label}`, m)
                      )}
                      {renderCell(`${row.year}-ytd`, row.ytd)}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

        <section className="forex-glass-card pf-card-hover rounded-3xl border p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-sans text-[16px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                  Account balance · derived from trades
                </h2>
                {dashboardBalance.points.length > 0 ? (
                  <p className="mt-1 inline-flex items-center gap-1.5 font-sans text-[12.5px] font-medium text-slate-500">
                    <span
                      className={`font-bold tabular-nums ${
                        dashboardBalance.delta >= 0
                          ? "text-[#099268]"
                          : "text-rose-600"
                      }`}
                    >
                      {dashboardBalance.delta >= 0 ? "▲" : "▼"}{" "}
                      {mask(formatSignedWholeUsd(dashboardBalance.delta))}
                    </span>
                    <span>this period</span>
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(["1M", "3M", "6M", "YTD", "1Y", "ALL"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setEquityRange(r)}
                    className={`rounded-full px-3 py-1 font-sans text-[11.5px] font-bold transition-all ${
                      equityRange === r
                        ? "bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_55%,#34d399_100%)] text-white shadow-xs"
                        : "border border-[#0f172a]/[0.08] bg-white/85 text-[#0f1728]/72 hover:text-[#0f1728]"
                    }`}
                  >
                    {r === "ALL" ? "All" : r}
                  </button>
                ))}
              </div>
            </div>

            {dashboardBalance.points.length === 0 ? (
              <div className="mt-4 py-10 text-center font-sans text-[13px] font-medium text-[#0f1728]/50">
                No trades yet.
              </div>
            ) : (
              <BalanceAreaChart
                points={dashboardBalance.points}
                isPositive={dashboardBalance.delta >= 0}
                mask={mask}
              />
            )}
          </section>

        {modeTrades.length === 0 ? (
          <section className="forex-glass-card border px-6 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#12d6a0]/14 text-[#12d6a0]">
              <TrendingUp className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-sans text-[18px] font-extrabold text-[#0f1728]">
              No trades yet
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm font-sans text-[13.5px] leading-relaxed font-normal text-[#0f1728]/50">
              Log your first trade using the A+ checklist to start tracking your edge.
            </p>
            <div className="mt-6">
              <Link
                href="/forex/journal"
                className="inline-flex items-center justify-center rounded-xl bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_55%,#34d399_100%)] px-6 py-3 font-sans text-[13.5px] font-bold text-white shadow-[0_18px_40px_rgba(16,185,129,0.22)] transition-all hover:brightness-105"
              >
                Log Your First Trade
              </Link>
            </div>
          </section>
        ) : null}
      </div>
      </>
      )}
    </div>
  );
}
