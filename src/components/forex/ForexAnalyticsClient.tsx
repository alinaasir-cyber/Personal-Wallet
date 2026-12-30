"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  Brain,
  Briefcase,
  Calendar as CalendarIcon,
  DollarSign,
  Flame,
  Info,
  Target,
  TrendingUp,
} from "lucide-react";
import type {
  SerializedForexAccount,
  SerializedForexPayout,
  SerializedForexTrade,
} from "@/lib/forex-queries";
import { formatUsd } from "@/lib/format";

type CategoryFilter = "LIVE_FUNDED" | "CHALLENGES" | "ALL";

function isChallengeAccount(acc: SerializedForexAccount): boolean {
  if (acc.accountType === "TRIAL") return true;
  if (acc.accountType === "PROP_CHALLENGE" && acc.status !== "Funded") {
    return true;
  }
  return false;
}

function computeEquityTicks(minVal: number, maxVal: number) {
  const rawMin = Math.min(0, minVal);
  const rawMax = Math.max(0, maxVal);
  const rawSpan = Math.max(rawMax - rawMin, 100);
  const roughStep = rawSpan / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  let niceNorm = 10;
  if (normalized <= 1) niceNorm = 1;
  else if (normalized <= 2) niceNorm = 2;
  else if (normalized <= 2.5) niceNorm = 2.5;
  else if (normalized <= 4) niceNorm = 4;
  else if (normalized <= 5) niceNorm = 5;
  else if (normalized <= 8) niceNorm = 8;
  const step = niceNorm * magnitude;
  const niceMin = Math.floor(rawMin / step) * step;
  const niceMax = Math.max(niceMin + step * 4, Math.ceil(rawMax / step) * step);
  const count = Math.round((niceMax - niceMin) / step);
  const ticks: number[] = [];
  for (let i = 0; i <= Math.min(count, 5); i += 1) {
    ticks.push(niceMin + step * i);
  }
  return {
    min: ticks[0],
    max: ticks[ticks.length - 1],
    ticks,
  };
}

function EquityCurveChart({
  points,
}: {
  points: { dateKey: string; cumulative: number }[];
}) {
  const width = 820;
  const height = 250;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const values = points.map((p) => p.cumulative);
  const { min: yMin, max: yMax, ticks } = computeEquityTicks(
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
    y: toY(p.cumulative),
  }));

  const linePath = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");

  const baselineY = toY(Math.max(yMin, 0));
  const areaPath =
    coords.length > 1
      ? `${linePath} L${coords[coords.length - 1].x.toFixed(
          1
        )},${baselineY.toFixed(1)} L${coords[0].x.toFixed(1)},${baselineY.toFixed(
          1
        )} Z`
      : "";

  const lastVal = points[points.length - 1]?.cumulative ?? 0;
  const strokeColor = lastVal >= 0 ? "#059669" : "#e11d48";

  const labelIndices = new Set<number>([0, coords.length - 1]);
  if (coords.length > 2) {
    const stepIdx = Math.max(1, Math.ceil((coords.length - 1) / 4));
    for (let i = stepIdx; i < coords.length - 1; i += stepIdx) {
      labelIndices.add(i);
    }
  }

  return (
    <div className="mt-4 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[245px] w-full min-w-[460px]"
        role="img"
        aria-label="Equity curve cumulative P&L over time"
      >
        <defs>
          <linearGradient id="analyticsEquityFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.2" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal dashed grid lines + Y-axis labels */}
        {ticks.map((tick) => {
          const y = toY(tick);
          const rounded = Math.round(tick);
          const label =
            rounded < 0
              ? `-$${Math.abs(rounded)}`
              : `$${rounded}`;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#cbd5e1"
                strokeOpacity="0.55"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="11"
                fontWeight="500"
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* Vertical dashed grid lines at labeled points */}
        {coords.map((pt, idx) => {
          if (!labelIndices.has(idx)) return null;
          return (
            <line
              key={`vgrid-${pt.dateKey}-${idx}`}
              x1={pt.x}
              y1={padTop}
              x2={pt.x}
              y2={padTop + plotH}
              stroke="#cbd5e1"
              strokeOpacity="0.45"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          );
        })}

        {areaPath ? <path d={areaPath} fill="url(#analyticsEquityFill)" /> : null}

        {coords.length > 1 ? (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {coords.map((pt, idx) => (
          <circle
            key={`pt-${pt.dateKey}-${idx}`}
            cx={pt.x}
            cy={pt.y}
            r={coords.length === 1 ? "5" : "3.5"}
            fill={coords.length === 1 ? strokeColor : "transparent"}
          >
            <title>
              {pt.dateKey}: {pt.cumulative >= 0 ? "+" : "-"}
              {formatUsd(Math.abs(pt.cumulative))}
            </title>
          </circle>
        ))}

        {/* X-axis date labels */}
        {coords.map((pt, idx) => {
          if (!labelIndices.has(idx)) return null;
          const anchor =
            coords.length === 1
              ? "middle"
              : idx === 0
                ? "start"
                : idx === coords.length - 1
                  ? "end"
                  : "middle";
          return (
            <text
              key={`x-${pt.dateKey}-${idx}`}
              x={pt.x}
              y={height - 8}
              textAnchor={anchor}
              fill="#64748b"
              fontSize="11"
              fontWeight="500"
            >
              {pt.dateKey}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function WinLossDonut({
  wins,
  losses,
  be,
  winRate,
}: {
  wins: number;
  losses: number;
  be: number;
  winRate: number;
}) {
  const total = wins + losses + be;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments =
    total > 0
      ? [
          { label: "Wins", count: wins, color: "#059669" },
          { label: "Losses", count: losses, color: "#ef4444" },
          { label: "B/E", count: be, color: "#94a3b8" },
        ]
          .filter((s) => s.count > 0)
          .reduce<
            { label: string; count: number; color: string; length: number; offset: number }[]
          >((acc, seg) => {
            const len = (seg.count / total) * circumference;
            const prevOffset =
              acc.length > 0
                ? acc[acc.length - 1].offset - acc[acc.length - 1].length
                : 0;
            acc.push({ ...seg, length: len, offset: prevOffset });
            return acc;
          }, [])
      : [];

  return (
    <div className="mt-5 flex flex-col items-center">
      <div className="relative h-[168px] w-[168px]">
        <svg viewBox="0 0 156 156" className="h-full w-full -rotate-90">
          <circle
            cx="78"
            cy="78"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="22"
          />
          {segments.map((seg) => (
            <circle
              key={seg.label}
              cx="78"
              cy="78"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="22"
              strokeDasharray={`${seg.length} ${circumference}`}
              strokeDashoffset={seg.offset}
              strokeLinecap="butt"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[24px] font-extrabold leading-none tracking-[-0.03em] text-[#0f1728] tabular-nums">
            {total > 0 ? `${winRate}%` : "0%"}
          </span>
          <span className="mt-1 text-[11px] font-medium text-slate-400">
            Win Rate
          </span>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3.5 text-[11.5px] font-semibold text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#059669]" aria-hidden="true" />
          <span>Wins ({wins})</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#ef4444]" aria-hidden="true" />
          <span>Losses ({losses})</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#94a3b8]" aria-hidden="true" />
          <span>B/E ({be})</span>
        </span>
      </div>
    </div>
  );
}

function SessionBarChart({
  items,
}: {
  items: { session: string; count: number; pnl: number }[];
}) {
  const width = 540;
  const height = 235;
  const padLeft = 34;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxCount = Math.max(...items.map((i) => i.count), 4);
  const step = Math.max(1, Math.ceil(maxCount / 4));
  const yMax = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);
  const toY = (val: number) => padTop + ((yMax - val) / yMax) * plotH;

  const colW = plotW / Math.max(items.length, 1);
  const barW = Math.min(62, colW * 0.44);

  return (
    <div className="mt-4 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[230px] w-full min-w-[340px]"
        role="img"
        aria-label="Performance by trading session"
      >
        {ticks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#cbd5e1"
                strokeOpacity="0.55"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="11"
                fontWeight="500"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const cx = padLeft + colW * (idx + 0.5);
          const x = cx - barW / 2;
          const barTop = toY(item.count);
          const barH = Math.max(0, padTop + plotH - barTop);
          const radius = Math.min(6, barH / 2);

          return (
            <g key={item.session}>
              <line
                x1={cx}
                y1={padTop}
                x2={cx}
                y2={padTop + plotH}
                stroke="#cbd5e1"
                strokeOpacity="0.45"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              {barH > 0 ? (
                <path
                  d={`M${x},${padTop + plotH} L${x},${barTop + radius} Q${x},${barTop} ${
                    x + radius
                  },${barTop} L${x + barW - radius},${barTop} Q${
                    x + barW
                  },${barTop} ${x + barW},${barTop + radius} L${
                    x + barW
                  },${padTop + plotH} Z`}
                  fill="#059669"
                >
                  <title>
                    {item.session}: {item.count}{" "}
                    {item.count === 1 ? "trade" : "trades"} (
                    {item.pnl >= 0 ? "+" : "-"}
                    {formatUsd(Math.abs(item.pnl))})
                  </title>
                </path>
              ) : null}
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                fill="#64748b"
                fontSize="11.5"
                fontWeight="500"
              >
                {item.session}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function DayOfWeekPnlChart({
  items,
}: {
  items: { day: string; pnl: number; count: number }[];
}) {
  const width = 540;
  const height = 235;
  const padLeft = 52;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const pnls = items.map((i) => i.pnl);
  const { min: yMin, max: yMax, ticks } = computeEquityTicks(
    Math.min(...pnls, 0),
    Math.max(...pnls, 0)
  );
  const ySpan = yMax - yMin || 1;
  const toY = (val: number) => padTop + ((yMax - val) / ySpan) * plotH;
  const zeroY = toY(0);

  const colW = plotW / items.length;
  const barW = Math.min(46, colW * 0.56);

  return (
    <div className="mt-4 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[230px] w-full min-w-[340px]"
        role="img"
        aria-label="PnL by day of week"
      >
        {ticks.map((tick) => {
          const y = toY(tick);
          const rounded = Math.round(tick);
          const label = rounded < 0 ? `-$${Math.abs(rounded)}` : `$${rounded}`;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#cbd5e1"
                strokeOpacity="0.55"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="11"
                fontWeight="500"
              >
                {label}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const cx = padLeft + colW * (idx + 0.5);
          const x = cx - barW / 2;
          const valY = toY(item.pnl);
          const isPos = item.pnl >= 0;
          const topY = isPos ? valY : zeroY;
          const barH = Math.abs(zeroY - valY);
          const radius = Math.min(6, barH / 2);

          return (
            <g key={item.day}>
              <line
                x1={cx}
                y1={padTop}
                x2={cx}
                y2={padTop + plotH}
                stroke="#cbd5e1"
                strokeOpacity="0.45"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              {barH > 0.5 ? (
                isPos ? (
                  <path
                    d={`M${x},${zeroY} L${x},${topY + radius} Q${x},${topY} ${
                      x + radius
                    },${topY} L${x + barW - radius},${topY} Q${
                      x + barW
                    },${topY} ${x + barW},${topY + radius} L${
                      x + barW
                    },${zeroY} Z`}
                    fill="#059669"
                  >
                    <title>
                      {item.day}: +{formatUsd(item.pnl)} ({item.count}{" "}
                      {item.count === 1 ? "trade" : "trades"})
                    </title>
                  </path>
                ) : (
                  <path
                    d={`M${x},${zeroY} L${x},${zeroY + barH - radius} Q${x},${
                      zeroY + barH
                    } ${x + radius},${zeroY + barH} L${
                      x + barW - radius
                    },${zeroY + barH} Q${x + barW},${zeroY + barH} ${
                      x + barW
                    },${zeroY + barH - radius} L${x + barW},${zeroY} Z`}
                    fill="#e11d48"
                  >
                    <title>
                      {item.day}: -{formatUsd(Math.abs(item.pnl))} ({item.count}{" "}
                      {item.count === 1 ? "trade" : "trades"})
                    </title>
                  </path>
                )
              ) : null}
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                fill="#64748b"
                fontSize="11.5"
                fontWeight="500"
              >
                {item.day}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const GRADE_BAR_COLORS: Record<string, string> = {
  "A+": "#059669",
  A: "#059669",
  B: "#047857",
  C: "#059669",
  D: "#4ade80",
  F: "#f87171",
};

function GradeDistributionChart({
  items,
}: {
  items: { grade: string; count: number }[];
}) {
  const width = 540;
  const height = 235;
  const padLeft = 34;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxCount = Math.max(...items.map((i) => i.count), 4);
  const step = Math.max(1, Math.ceil(maxCount / 4));
  const yMax = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);
  const toY = (val: number) => padTop + ((yMax - val) / yMax) * plotH;

  const colW = plotW / Math.max(items.length, 1);
  const barW = Math.min(92, colW * 0.68);

  return (
    <div className="mt-4 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[230px] w-full min-w-[340px]"
        role="img"
        aria-label="Setup grade distribution"
      >
        {ticks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#cbd5e1"
                strokeOpacity="0.55"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="11"
                fontWeight="500"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const cx = padLeft + colW * (idx + 0.5);
          const x = cx - barW / 2;
          const barTop = toY(item.count);
          const barH = Math.max(0, padTop + plotH - barTop);
          const radius = Math.min(6, barH / 2);
          const color = GRADE_BAR_COLORS[item.grade] ?? "#059669";

          return (
            <g key={item.grade}>
              <line
                x1={cx}
                y1={padTop}
                x2={cx}
                y2={padTop + plotH}
                stroke="#cbd5e1"
                strokeOpacity="0.45"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              {barH > 0 ? (
                <path
                  d={`M${x},${padTop + plotH} L${x},${barTop + radius} Q${x},${barTop} ${
                    x + radius
                  },${barTop} L${x + barW - radius},${barTop} Q${
                    x + barW
                  },${barTop} ${x + barW},${barTop + radius} L${
                    x + barW
                  },${padTop + plotH} Z`}
                  fill={color}
                >
                  <title>
                    Grade {item.grade}: {item.count}{" "}
                    {item.count === 1 ? "trade" : "trades"}
                  </title>
                </path>
              ) : null}
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                fill="#64748b"
                fontSize="11.5"
                fontWeight="600"
              >
                {item.grade}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const RR_BUCKET_COLORS = [
  "#059669",
  "#047857",
  "#10b981",
  "#34d399",
  "#6ee7b7",
];

function RiskRewardDistributionChart({
  items,
}: {
  items: { label: string; count: number }[];
}) {
  const width = 540;
  const height = 235;
  const padLeft = 34;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxCount = Math.max(...items.map((i) => i.count), 4);
  const step = Math.max(1, Math.ceil(maxCount / 4));
  const yMax = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);
  const toY = (val: number) => padTop + ((yMax - val) / yMax) * plotH;

  const colW = plotW / items.length;
  const barW = Math.min(68, colW * 0.64);

  return (
    <div className="mt-4 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[230px] w-full min-w-[340px]"
        role="img"
        aria-label="Risk to reward distribution"
      >
        {ticks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#cbd5e1"
                strokeOpacity="0.55"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="11"
                fontWeight="500"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const cx = padLeft + colW * (idx + 0.5);
          const x = cx - barW / 2;
          const barTop = toY(item.count);
          const barH = Math.max(0, padTop + plotH - barTop);
          const radius = Math.min(6, barH / 2);
          const color = RR_BUCKET_COLORS[idx] ?? "#059669";

          return (
            <g key={item.label}>
              <line
                x1={cx}
                y1={padTop}
                x2={cx}
                y2={padTop + plotH}
                stroke="#cbd5e1"
                strokeOpacity="0.45"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              {barH > 0 ? (
                <path
                  d={`M${x},${padTop + plotH} L${x},${barTop + radius} Q${x},${barTop} ${
                    x + radius
                  },${barTop} L${x + barW - radius},${barTop} Q${
                    x + barW
                  },${barTop} ${x + barW},${barTop + radius} L${
                    x + barW
                  },${padTop + plotH} Z`}
                  fill={color}
                >
                  <title>
                    {item.label}: {item.count}{" "}
                    {item.count === 1 ? "trade" : "trades"}
                  </title>
                </path>
              ) : null}
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                fill="#64748b"
                fontSize="11"
                fontWeight="500"
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function PsychologyInsightsChart({
  items,
}: {
  items: { tag: string; count: number; wins: number; losses: number; pnl: number }[];
}) {
  const width = 540;
  const height = 235;
  const padLeft = 52;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const pnls = items.map((i) => i.pnl);
  const { min: yMin, max: yMax, ticks } = computeEquityTicks(
    Math.min(...pnls, 0),
    Math.max(...pnls, 0)
  );
  const ySpan = yMax - yMin || 1;
  const toY = (val: number) => padTop + ((yMax - val) / ySpan) * plotH;
  const zeroY = toY(0);

  const colW = plotW / Math.max(items.length, 1);
  const barW = Math.min(48, colW * 0.56);

  return (
    <div className="mt-4 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[230px] w-full min-w-[360px]"
        role="img"
        aria-label="Psychology insights bar chart"
      >
        {ticks.map((tick) => {
          const y = toY(tick);
          const rounded = Math.round(tick);
          const label = rounded < 0 ? `-$${Math.abs(rounded)}` : `$${rounded}`;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#cbd5e1"
                strokeOpacity="0.55"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="11"
                fontWeight="500"
              >
                {label}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const cx = padLeft + colW * (idx + 0.5);
          const x = cx - barW / 2;
          const valY = toY(item.pnl);
          const isPos = item.pnl >= 0;
          const topY = isPos ? valY : zeroY;
          const barH = Math.abs(zeroY - valY);
          const radius = Math.min(6, barH / 2);
          const decided = item.wins + item.losses;
          const tagWr = decided > 0 ? Math.round((item.wins / decided) * 100) : 0;
          const shortTag =
            item.tag.length > 10 ? `${item.tag.slice(0, 9)}…` : item.tag;

          return (
            <g key={item.tag}>
              <line
                x1={cx}
                y1={padTop}
                x2={cx}
                y2={padTop + plotH}
                stroke="#cbd5e1"
                strokeOpacity="0.45"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              {barH > 0.5 ? (
                isPos ? (
                  <path
                    d={`M${x},${zeroY} L${x},${topY + radius} Q${x},${topY} ${
                      x + radius
                    },${topY} L${x + barW - radius},${topY} Q${
                      x + barW
                    },${topY} ${x + barW},${topY + radius} L${
                      x + barW
                    },${zeroY} Z`}
                    fill="#059669"
                  >
                    <title>
                      {item.tag}: +{formatUsd(item.pnl)} ({item.count}{" "}
                      {item.count === 1 ? "trade" : "trades"} · {tagWr}% WR)
                    </title>
                  </path>
                ) : (
                  <path
                    d={`M${x},${zeroY} L${x},${zeroY + barH - radius} Q${x},${
                      zeroY + barH
                    } ${x + radius},${zeroY + barH} L${
                      x + barW - radius
                    },${zeroY + barH} Q${x + barW},${zeroY + barH} ${
                      x + barW
                    },${zeroY + barH - radius} L${x + barW},${zeroY} Z`}
                    fill="#e11d48"
                  >
                    <title>
                      {item.tag}: -{formatUsd(Math.abs(item.pnl))} ({item.count}{" "}
                      {item.count === 1 ? "trade" : "trades"} · {tagWr}% WR)
                    </title>
                  </path>
                )
              ) : null}
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                fill="#64748b"
                fontSize="11"
                fontWeight="500"
              >
                <title>{item.tag}</title>
                {shortTag}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const MONTH_SHORT_LABELS = [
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

function MonthlyPnlChart({
  items,
}: {
  items: { monthKey: string; label: string; pnl: number; count: number }[];
}) {
  const width = 760;
  const height = 270;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const pnls = items.map((i) => i.pnl);
  const { min: yMin, max: yMax, ticks } = computeEquityTicks(
    Math.min(...pnls, 0),
    Math.max(...pnls, 0)
  );
  const ySpan = yMax - yMin || 1;
  const toY = (val: number) => padTop + ((yMax - val) / ySpan) * plotH;
  const zeroY = toY(0);

  const colW = plotW / Math.max(items.length, 1);
  const barW = Math.min(480, colW * 0.72);

  return (
    <div className="mt-4 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[265px] w-full min-w-[420px]"
        role="img"
        aria-label="Monthly PnL performance"
      >
        {ticks.map((tick) => {
          const y = toY(tick);
          const rounded = Math.round(tick);
          const label = rounded < 0 ? `-$${Math.abs(rounded)}` : `$${rounded}`;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#cbd5e1"
                strokeOpacity="0.55"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="11"
                fontWeight="500"
              >
                {label}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const cx = padLeft + colW * (idx + 0.5);
          const x = cx - barW / 2;
          const valY = toY(item.pnl);
          const isPos = item.pnl >= 0;
          const topY = isPos ? valY : zeroY;
          const barH = Math.abs(zeroY - valY);
          const radius = Math.min(6, barH / 2);

          return (
            <g key={item.monthKey}>
              <line
                x1={cx}
                y1={padTop}
                x2={cx}
                y2={padTop + plotH}
                stroke="#cbd5e1"
                strokeOpacity="0.45"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              {barH > 0.5 ? (
                isPos ? (
                  <path
                    d={`M${x},${zeroY} L${x},${topY + radius} Q${x},${topY} ${
                      x + radius
                    },${topY} L${x + barW - radius},${topY} Q${
                      x + barW
                    },${topY} ${x + barW},${topY + radius} L${
                      x + barW
                    },${zeroY} Z`}
                    fill="#059669"
                  >
                    <title>
                      {item.label}: +{formatUsd(item.pnl)} ({item.count}{" "}
                      {item.count === 1 ? "trade" : "trades"})
                    </title>
                  </path>
                ) : (
                  <path
                    d={`M${x},${zeroY} L${x},${zeroY + barH - radius} Q${x},${
                      zeroY + barH
                    } ${x + radius},${zeroY + barH} L${
                      x + barW - radius
                    },${zeroY + barH} Q${x + barW},${zeroY + barH} ${
                      x + barW
                    },${zeroY + barH - radius} L${x + barW},${zeroY} Z`}
                    fill="#e11d48"
                  >
                    <title>
                      {item.label}: -{formatUsd(Math.abs(item.pnl))} (
                      {item.count} {item.count === 1 ? "trade" : "trades"})
                    </title>
                  </path>
                )
              ) : null}
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                fill="#64748b"
                fontSize="11.5"
                fontWeight="500"
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function ForexAnalyticsClient({
  sessionDateLabel,
  accounts,
  trades,
  payouts,
  journalEntriesCount,
}: {
  sessionDateLabel: string;
  accounts: SerializedForexAccount[];
  trades: SerializedForexTrade[];
  payouts: SerializedForexPayout[];
  journalEntriesCount: number;
}) {
  const [dataMode, setDataMode] = useState<"LIVE" | "BACKTEST">("LIVE");
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [accountId, setAccountId] = useState("all");
  const [symbol, setSymbol] = useState("all");
  const [session, setSession] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const modeTrades = useMemo(
    () => trades.filter((t) => t.dataMode === dataMode),
    [trades, dataMode]
  );

  const visibleAccounts = useMemo(() => {
    if (category === "LIVE_FUNDED") {
      return accounts.filter((a) => !isChallengeAccount(a));
    }
    if (category === "CHALLENGES") {
      return accounts.filter((a) => isChallengeAccount(a));
    }
    return accounts;
  }, [accounts, category]);

  const symbolOptions = useMemo(
    () => [...new Set(modeTrades.map((t) => t.symbol).filter(Boolean))].sort(),
    [modeTrades]
  );

  const sessionOptions = useMemo(
    () => [...new Set(modeTrades.map((t) => t.session).filter(Boolean))].sort(),
    [modeTrades]
  );

  const visibleAccountIds = useMemo(
    () => new Set(visibleAccounts.map((a) => a.id)),
    [visibleAccounts]
  );

  const filteredTrades = useMemo(() => {
    return modeTrades.filter((t) => {
      if (accountId !== "all") {
        if (!t.accountIds.includes(accountId)) return false;
      } else if (category !== "ALL") {
        if (!t.accountIds.some((id) => visibleAccountIds.has(id))) {
          return false;
        }
      }
      if (symbol !== "all" && t.symbol !== symbol) return false;
      if (session !== "all" && t.session !== session) return false;
      const dateKey = t.tradedAt.slice(0, 10);
      if (startDate && dateKey < startDate) return false;
      if (endDate && dateKey > endDate) return false;
      return true;
    });
  }, [
    modeTrades,
    accountId,
    category,
    visibleAccountIds,
    symbol,
    session,
    startDate,
    endDate,
  ]);

  const winsCount = filteredTrades.filter((t) => t.status === "WIN").length;
  const lossesCount = filteredTrades.filter((t) => t.status === "LOSS").length;
  const beCount = filteredTrades.filter((t) => t.status === "BE").length;
  const closedCount = winsCount + lossesCount + beCount;
  const winRate =
    winsCount + lossesCount > 0
      ? Math.round((winsCount / (winsCount + lossesCount)) * 100)
      : 0;

  const totalPnl = filteredTrades.reduce((s, t) => s + t.pnlUsd, 0);

  const equityCurvePoints = useMemo(() => {
    const byDay = new Map<string, number>();
    const ordered = [...filteredTrades].sort(
      (a, b) =>
        new Date(a.tradedAt).getTime() - new Date(b.tradedAt).getTime() ||
        a.tradeNo - b.tradeNo
    );
    for (const t of ordered) {
      if (t.status === "ACTIVE" && t.pnlUsd === 0) continue;
      const key = t.tradedAt.slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + t.pnlUsd);
    }
    const keys = Array.from(byDay.keys()).sort((a, b) => a.localeCompare(b));
    return keys.reduce<{ dateKey: string; cumulative: number }[]>(
      (acc, dateKey) => {
        const prev = acc.length > 0 ? acc[acc.length - 1].cumulative : 0;
        acc.push({ dateKey, cumulative: prev + (byDay.get(dateKey) ?? 0) });
        return acc;
      },
      []
    );
  }, [filteredTrades]);

  const sessionStats = useMemo(() => {
    const map = new Map<string, { count: number; pnl: number }>();
    for (const t of filteredTrades) {
      const key = t.session || "Other";
      const cur = map.get(key) ?? { count: 0, pnl: 0 };
      cur.count += 1;
      cur.pnl += t.pnlUsd;
      map.set(key, cur);
    }
    return Array.from(map.entries())
      .map(([sess, stats]) => ({ session: sess, ...stats }))
      .sort((a, b) => b.count - a.count || b.pnl - a.pnl);
  }, [filteredTrades]);

  const topSymbols = useMemo(() => {
    const map = new Map<
      string,
      { symbol: string; count: number; wins: number; losses: number; pnl: number }
    >();
    for (const t of filteredTrades) {
      const cur = map.get(t.symbol) ?? {
        symbol: t.symbol,
        count: 0,
        wins: 0,
        losses: 0,
        pnl: 0,
      };
      cur.count += 1;
      if (t.status === "WIN") cur.wins += 1;
      else if (t.status === "LOSS") cur.losses += 1;
      cur.pnl += t.pnlUsd;
      map.set(t.symbol, cur);
    }
    return Array.from(map.values())
      .sort((a, b) => b.pnl - a.pnl || b.count - a.count)
      .slice(0, 6);
  }, [filteredTrades]);

  const dayOfWeekStats = useMemo(() => {
    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const buckets = names.map((day) => ({ day, pnl: 0, count: 0 }));
    for (const t of filteredTrades) {
      const dateStr = t.tradedAt.slice(0, 10);
      const [y, m, d] = dateStr.split("-").map(Number);
      if (!y || !m || !d) continue;
      const dow = new Date(y, m - 1, d).getDay();
      buckets[dow].pnl += t.pnlUsd;
      buckets[dow].count += 1;
    }
    return buckets;
  }, [filteredTrades]);

  const gradeStats = useMemo(() => {
    const order = ["A+", "A", "B", "C", "D", "F"];
    const map = new Map<string, number>();
    for (const t of filteredTrades) {
      const g = (t.grade || "C").trim().toUpperCase();
      map.set(g, (map.get(g) ?? 0) + 1);
    }
    return order
      .map((grade) => ({ grade, count: map.get(grade) ?? 0 }))
      .filter((item) => item.count > 0);
  }, [filteredTrades]);

  const psychologyStats = useMemo(() => {
    const map = new Map<
      string,
      { tag: string; count: number; wins: number; losses: number; pnl: number }
    >();
    for (const t of filteredTrades) {
      for (const rawTag of t.psychology) {
        const tag = rawTag.trim();
        if (!tag) continue;
        const cur = map.get(tag) ?? {
          tag,
          count: 0,
          wins: 0,
          losses: 0,
          pnl: 0,
        };
        cur.count += 1;
        if (t.status === "WIN") cur.wins += 1;
        else if (t.status === "LOSS") cur.losses += 1;
        cur.pnl += t.pnlUsd;
        map.set(tag, cur);
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || b.pnl - a.pnl
    );
  }, [filteredTrades]);

  const rrBuckets = useMemo(() => {
    const buckets = [
      { label: "< 1:1", count: 0 },
      { label: "1:1 - 2:1", count: 0 },
      { label: "2:1 - 3:1", count: 0 },
      { label: "3:1 - 5:1", count: 0 },
      { label: "5:1+", count: 0 },
    ];
    for (const t of filteredTrades) {
      const rr = t.slPips > 0 ? t.tpPips / t.slPips : 0;
      if (rr < 1) buckets[0].count += 1;
      else if (rr < 2) buckets[1].count += 1;
      else if (rr < 3) buckets[2].count += 1;
      else if (rr < 5) buckets[3].count += 1;
      else buckets[4].count += 1;
    }
    return buckets;
  }, [filteredTrades]);

  const avgRrRatio = useMemo(() => {
    if (filteredTrades.length === 0) return 0;
    const sum = filteredTrades.reduce(
      (s, t) => s + (t.slPips > 0 ? t.tpPips / t.slPips : 0),
      0
    );
    return sum / filteredTrades.length;
  }, [filteredTrades]);

  const filteredPayouts = useMemo(() => {
    return payouts.filter((p) => {
      if (p.status !== "PAID" && p.status !== "APPROVED") return false;
      if (accountId !== "all") {
        if (p.accountId !== accountId) return false;
      } else if (category !== "ALL") {
        if (!visibleAccountIds.has(p.accountId)) return false;
      }
      const dateKey = p.payoutDate.slice(0, 10);
      if (startDate && dateKey < startDate) return false;
      if (endDate && dateKey > endDate) return false;
      return true;
    });
  }, [payouts, accountId, category, visibleAccountIds, startDate, endDate]);

  const totalPayoutsUsd = filteredPayouts.reduce((s, p) => s + p.traderShare, 0);
  const payoutFirmsCount = new Set(filteredPayouts.map((p) => p.propFirm)).size;

  const monthlyPnlSeries = useMemo(() => {
    const map = new Map<string, { pnl: number; count: number }>();
    for (const t of filteredTrades) {
      if (t.status === "ACTIVE" && t.pnlUsd === 0) continue;
      const monthKey = t.tradedAt.slice(0, 7);
      const cur = map.get(monthKey) ?? { pnl: 0, count: 0 };
      cur.pnl += t.pnlUsd;
      cur.count += 1;
      map.set(monthKey, cur);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([monthKey, val]) => {
        const mIdx = Number(monthKey.slice(5, 7)) - 1;
        return {
          monthKey,
          label: MONTH_SHORT_LABELS[mIdx] ?? monthKey,
          pnl: val.pnl,
          count: val.count,
        };
      });
  }, [filteredTrades]);

  const closedOnlyTrades = filteredTrades.filter((t) => t.status !== "ACTIVE");
  const bestTradeUsd =
    closedOnlyTrades.length > 0
      ? Math.max(0, ...closedOnlyTrades.map((t) => t.pnlUsd))
      : 0;
  const worstTradeUsd =
    closedOnlyTrades.length > 0
      ? Math.min(0, ...closedOnlyTrades.map((t) => t.pnlUsd))
      : 0;

  const pendingPayoutsUsd = useMemo(() => {
    return payouts
      .filter((p) => {
        if (p.status !== "PENDING") return false;
        if (accountId !== "all") return p.accountId === accountId;
        if (category !== "ALL") return visibleAccountIds.has(p.accountId);
        return true;
      })
      .reduce((s, p) => s + p.traderShare, 0);
  }, [payouts, accountId, category, visibleAccountIds]);

  const displayedAccounts = useMemo(() => {
    const base =
      accountId !== "all"
        ? visibleAccounts.filter((a) => a.id === accountId)
        : visibleAccounts;
    return base.map((acc) => {
      const accTrades = filteredTrades.filter((t) => t.accountIds.includes(acc.id));
      const accPnl = accTrades.reduce((s, t) => s + t.pnlUsd, 0);
      return {
        id: acc.id,
        name: acc.name,
        status: acc.status,
        tradesCount: accTrades.length,
        pnl: accPnl,
      };
    });
  }, [visibleAccounts, accountId, filteredTrades]);

  const monthlyPayoutTrend = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of filteredPayouts) {
      const monthKey = p.payoutDate.slice(0, 7);
      map.set(monthKey, (map.get(monthKey) ?? 0) + p.traderShare);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, total]) => ({ month, total }));
  }, [filteredPayouts]);

  const payoutsByFirm = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of filteredPayouts) {
      map.set(p.propFirm, (map.get(p.propFirm) ?? 0) + p.traderShare);
    }
    return Array.from(map.entries())
      .map(([firm, total]) => ({ firm, total }))
      .sort((a, b) => b.total - a.total);
  }, [filteredPayouts]);

  const activeAccountsCount = visibleAccounts.filter(
    (a) => a.status !== "Breached" && a.status !== "Inactive"
  ).length;

  const formatSignedPnl = (amount: number) => {
    const abs = formatUsd(Math.abs(amount));
    if (amount > 0) return `+${abs}`;
    if (amount < 0) return `-${abs}`;
    return abs;
  };

  const kpiCards = [
    {
      label: "Total Trades",
      value: String(filteredTrades.length),
      sub: `${winsCount}W / ${lossesCount}L / ${beCount}BE`,
      cardCls:
        "border-[#cef1e6] bg-gradient-to-b from-[#d8f7ee] via-[#f2fcf9] to-white hover:border-[#7ee2c4]",
      iconCls: "bg-[#e3f9f2] text-[#0ec493]",
      Icon: BookOpen,
    },
    {
      label: "Win Rate",
      value: `${winRate}%`,
      sub:
        closedCount === 0
          ? "No closed trades"
          : winRate >= 50
            ? "Above average"
            : "Below 50%",
      cardCls:
        "border-[#d5f5e9] bg-gradient-to-b from-[#e3f9f2] via-[#f5f7ff] to-white hover:border-[#a7f3d0]",
      iconCls: "bg-[#e5f6f3] text-[#0ec493]",
      Icon: Target,
    },
    {
      label: "Total PnL",
      value: formatSignedPnl(totalPnl),
      sub:
        totalPnl > 0
          ? "Profitable"
          : totalPnl < 0
            ? "Drawdown"
            : "Break even",
      cardCls:
        "border-[#f8e1ba] bg-gradient-to-b from-[#feeed4] via-[#fffaf0] to-white hover:border-[#fcd34d]",
      iconCls: "bg-[#e7f7f0] text-[#0ec493]",
      Icon: TrendingUp,
    },
    {
      label: "Avg Risk:Reward",
      value: `1:${avgRrRatio.toFixed(2)}`,
      sub:
        filteredTrades.length === 0
          ? "No trades yet"
          : avgRrRatio >= 2
            ? "Strong R:R"
            : avgRrRatio >= 1
              ? "Solid R:R"
              : "Needs work",
      cardCls:
        "border-[#d6f0cb] bg-gradient-to-b from-[#e4f9da] via-[#f5fcf1] to-white hover:border-[#86efac]",
      iconCls: "bg-[#e5f6f0] text-[#0ec493]",
      Icon: Activity,
    },
    {
      label: "Total Payouts",
      value: formatUsd(totalPayoutsUsd),
      sub: `${filteredPayouts.length} ${
        filteredPayouts.length === 1 ? "payout" : "payouts"
      } from ${payoutFirmsCount} ${payoutFirmsCount === 1 ? "firm" : "firms"}`,
      cardCls:
        "border-[#e3dbfc] bg-gradient-to-b from-[#ede8ff] via-[#f8f6ff] to-white hover:border-[#c4b5fd]",
      iconCls: "bg-[#e7f4f6] text-[#0ec493]",
      Icon: DollarSign,
    },
    {
      label: "Active Accounts",
      value: String(activeAccountsCount),
      sub: `${journalEntriesCount} journal ${
        journalEntriesCount === 1 ? "entry" : "entries"
      }`,
      cardCls:
        "border-[#cef1e6] bg-gradient-to-b from-[#d8f7ee] via-[#f2fcf9] to-white hover:border-[#7ee2c4]",
      iconCls: "bg-[#e3f9f2] text-[#0ec493]",
      Icon: Briefcase,
    },
  ];

  return (
    <div className="forex-dashboard space-y-4">
      {/* Header Bar */}
      <header className="pf-card-hover flex flex-wrap items-center justify-between gap-3 border px-4 py-2.5 sm:px-5">
        <div>
          <h1 className="font-sans text-[16.32px] leading-[1.2] font-extrabold tracking-tight text-[#0f1728]">
            Analytics Center
          </h1>
          <p className="mt-0.5 font-sans text-[13.12px] leading-[1.6] font-normal text-[#0f1728]/50">
            Break down performance by setup, session, and behavioral pattern.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-sans text-[12.8px] font-bold transition-all ${dataMode === "LIVE"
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
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-sans text-[12.8px] font-bold transition-all ${dataMode === "BACKTEST"
                ? "bg-white/85 text-[#0f1728] shadow-[inset_0_0_0_1px_rgba(15,23,42,0.14)]"
                : "text-[#0f1728]/72 hover:text-[#0f1728]"
                }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#10b981]" />
              Backtest
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-[#0f172a]/[0.08] bg-white/80 px-3 py-1.5">
            <CalendarIcon className="h-4 w-4 shrink-0 text-[#12d6a0]" aria-hidden="true" />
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

      {/* Export to PDF action */}
      <div className="flex justify-end" data-no-print>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-5 text-[13px] font-extrabold text-white shadow-[0_12px_28px_-8px_rgba(16,185,129,0.55)] transition-all duration-200 hover:-translate-y-[2px] hover:shadow-[0_16px_34px_-8px_rgba(16,185,129,0.65)] hover:brightness-[1.03] active:translate-y-0"
        >
          Export to PDF
        </button>
      </div>

      {/* Light Mint Glass Filter Bar */}
      <section
        aria-label="Analytics filters"
        data-no-print
        className="payout-card rounded-2xl border border-[#bceee0] bg-gradient-to-b from-[#cff8ed] via-[#ecfbf7] to-white p-4 hover:border-[#7ee2c4]"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[auto_1fr_1fr_1fr_1fr_1fr] xl:items-end">
          {/* Category segmented control */}
          <div className="space-y-1.5">
            <span className="block text-[11.5px] font-semibold text-slate-500">
              Category
            </span>
            <div className="flex items-center gap-2">
              <div
                role="radiogroup"
                aria-label="Account category"
                className="inline-flex min-h-[42px] items-center gap-0.5 rounded-xl border border-[#dcece7] bg-white/75 p-1 shadow-[0_2px_8px_-3px_rgba(15,23,42,0.08)] transition-all hover:border-[#a7e3d1] hover:shadow-[0_4px_12px_-4px_rgba(14,196,147,0.2)]"
              >
                {[
                  { id: "LIVE_FUNDED" as const, label: "Live/Funded" },
                  { id: "CHALLENGES" as const, label: "Challenges" },
                  { id: "ALL" as const, label: "All accounts" },
                ].map((opt) => {
                  const active = category === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setCategory(opt.id);
                        setAccountId("all");
                      }}
                      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[12px] font-bold transition-all ${active
                        ? "bg-white text-[#0f1728] shadow-[0_2px_6px_-2px_rgba(15,23,42,0.12)]"
                        : "text-slate-600 hover:text-[#0f1728]"
                        }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <span
                title="Filter analytics by Live/Funded accounts, Prop Challenges, or all accounts."
                className="inline-flex h-5 w-5 shrink-0 cursor-help items-center justify-center rounded-full text-slate-400 transition-colors hover:text-slate-600"
              >
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
          </div>

          {/* Account */}
          <label className="min-w-0 space-y-1.5">
            <span className="block text-[11.5px] font-semibold text-slate-500">
              Account
            </span>
            <select
              aria-label="Filter analytics by account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13px] font-medium text-[#0f1728] shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
            >
              <option value="all">All Accounts</option>
              {visibleAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </label>

          {/* Symbol */}
          <label className="min-w-0 space-y-1.5">
            <span className="block text-[11.5px] font-semibold text-slate-500">
              Symbol
            </span>
            <select
              aria-label="Filter analytics by symbol"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13px] font-medium text-[#0f1728] shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
            >
              <option value="all">All Symbols</option>
              {symbolOptions.map((sym) => (
                <option key={sym} value={sym}>
                  {sym}
                </option>
              ))}
            </select>
          </label>

          {/* Session */}
          <label className="min-w-0 space-y-1.5">
            <span className="block text-[11.5px] font-semibold text-slate-500">
              Session
            </span>
            <select
              aria-label="Filter analytics by session"
              value={session}
              onChange={(e) => setSession(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13px] font-medium text-[#0f1728] shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
            >
              <option value="all">All Sessions</option>
              {sessionOptions.map((sess) => (
                <option key={sess} value={sess}>
                  {sess}
                </option>
              ))}
            </select>
          </label>

          {/* Start Date */}
          <label className="min-w-0 space-y-1.5">
            <span className="block text-[11.5px] font-semibold text-slate-500">
              Start Date
            </span>
            <input
              aria-label="Analytics start date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13px] font-medium text-[#0f1728] shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
            />
          </label>

          {/* End Date */}
          <label className="min-w-0 space-y-1.5">
            <span className="block text-[11.5px] font-semibold text-slate-500">
              End Date
            </span>
            <input
              aria-label="Analytics end date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13px] font-medium text-[#0f1728] shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
            />
          </label>
        </div>
      </section>

      {/* 6 Pastel KPI Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((card) => {
          const Icon = card.Icon;
          return (
            <article
              key={card.label}
              className={`payout-card rounded-2xl border p-4 ${card.cardCls}`}
            >
              <div
                className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${card.iconCls}`}
              >
                <Icon className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              </div>
              <p className="mt-4 text-[21px] font-extrabold leading-tight tracking-[-0.025em] text-[#0f1728] tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-[12px] font-semibold text-slate-600">
                {card.label}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                {card.sub}
              </p>
            </article>
          );
        })}
      </section>

      {/* Equity Curve + Win/Loss Ratio */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_300px]">
        <section className="payout-card rounded-2xl border border-[#bceee0] bg-gradient-to-b from-[#d1faee] via-[#effcf8] to-white p-5 hover:border-[#7ee2c4]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e3f9f2] text-[#0ec493]">
              <TrendingUp className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                Equity Curve
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                Cumulative P&amp;L over time
              </p>
            </div>
          </div>

          {equityCurvePoints.length === 0 ? (
            <div className="flex h-[245px] items-center justify-center text-[13px] font-medium text-slate-400">
              No closed trades in this period.
            </div>
          ) : (
            <EquityCurveChart points={equityCurvePoints} />
          )}
        </section>

        <section className="payout-card rounded-2xl border border-[#d5f5e9] bg-gradient-to-b from-[#e6edff] via-[#f4f7ff] to-white p-5 hover:border-[#a7f3d0]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e3f7f2] text-[#0ec493]">
              <Target className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                Win/Loss Ratio
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                Trade outcome distribution
              </p>
            </div>
          </div>

          <WinLossDonut
            wins={winsCount}
            losses={lossesCount}
            be={beCount}
            winRate={winRate}
          />
        </section>
      </div>

      {/* Performance by Session + Top Symbols */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="payout-card rounded-2xl border border-[#f8e1ba] bg-gradient-to-b from-[#feeed4] via-[#fffaf0] to-white p-5 hover:border-[#fcd34d]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e3f9f2] text-[#0ec493]">
              <CalendarIcon className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                Performance by Session
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                London vs New York vs Asian vs Sydney
              </p>
            </div>
          </div>

          {sessionStats.length === 0 ? (
            <div className="flex h-[230px] items-center justify-center text-[13px] font-medium text-slate-400">
              No session data in this period.
            </div>
          ) : (
            <SessionBarChart items={sessionStats} />
          )}
        </section>

        <section className="payout-card rounded-2xl border border-[#d6f0cb] bg-gradient-to-b from-[#e4f9da] via-[#f5fcf1] to-white p-5 hover:border-[#86efac]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#dff7ec] text-[#0ec493]">
              <BarChart3 className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                Top Symbols
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                Performance by trading pair
              </p>
            </div>
          </div>

          {topSymbols.length === 0 ? (
            <div className="flex h-[230px] items-center justify-center text-[13px] font-medium text-slate-400">
              No symbols traded in this period.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-emerald-900/[0.06]">
              {topSymbols.map((item) => {
                const decided = item.wins + item.losses;
                const symWr =
                  decided > 0 ? Math.round((item.wins / decided) * 100) : 0;
                const isPos = item.pnl >= 0;
                return (
                  <div
                    key={item.symbol}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          isPos
                            ? "bg-[#d5f5e9] text-[#059669]"
                            : "bg-rose-100 text-rose-600"
                        }`}
                      >
                        {isPos ? (
                          <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                        ) : (
                          <ArrowDownRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-extrabold text-[#0f1728]">
                          {item.symbol}
                        </p>
                        <p className="text-[11.5px] font-medium text-slate-500">
                          {item.count} {item.count === 1 ? "trade" : "trades"} ·{" "}
                          {symWr}% WR
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={`text-[14px] font-extrabold tabular-nums ${
                          isPos ? "text-[#059669]" : "text-rose-600"
                        }`}
                      >
                        {formatSignedPnl(item.pnl)}
                      </p>
                      <p className="text-[11px] font-medium text-slate-400 tabular-nums">
                        {item.wins}W / {item.losses}L
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* PnL by Day of Week + Setup Grade Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="payout-card rounded-2xl border border-[#e3dbfc] bg-gradient-to-b from-[#ede8ff] via-[#f8f6ff] to-white p-5 hover:border-[#c4b5fd]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e3f9f2] text-[#0ec493]">
              <CalendarIcon className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                PnL by Day of Week
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                Which days are most profitable
              </p>
            </div>
          </div>

          {filteredTrades.length === 0 ? (
            <div className="flex h-[230px] items-center justify-center text-[13px] font-medium text-slate-400">
              No trades in this period.
            </div>
          ) : (
            <DayOfWeekPnlChart items={dayOfWeekStats} />
          )}
        </section>

        <section className="payout-card rounded-2xl border border-[#bceee0] bg-gradient-to-b from-[#d1faee] via-[#effcf8] to-white p-5 hover:border-[#7ee2c4]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#dff7ec] text-[#0ec493]">
              <Award className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                Setup Grade Distribution
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                Quality of your trade setups
              </p>
            </div>
          </div>

          {gradeStats.length === 0 ? (
            <div className="flex h-[230px] items-center justify-center text-[13px] font-medium text-slate-400">
              No graded trades in this period.
            </div>
          ) : (
            <GradeDistributionChart items={gradeStats} />
          )}
        </section>
      </div>

      {/* Psychology Insights + Risk:Reward Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="payout-card rounded-2xl border border-[#d5f5e9] bg-gradient-to-b from-[#e6edff] via-[#f4f7ff] to-white p-5 hover:border-[#a7f3d0]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#d7f5ee] text-[#0ec493]">
              <Brain className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                Psychology Insights
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                Mental state impact on performance
              </p>
            </div>
          </div>

          {psychologyStats.length === 0 ? (
            <div className="flex h-[230px] items-center justify-center text-[13px] font-medium text-slate-400">
              No psychology tags recorded in this period.
            </div>
          ) : (
            <PsychologyInsightsChart items={psychologyStats} />
          )}
        </section>

        <section className="payout-card rounded-2xl border border-[#f8e1ba] bg-gradient-to-b from-[#feeed4] via-[#fffaf0] to-white p-5 hover:border-[#fcd34d]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#dff7ec] text-[#0ec493]">
              <Activity className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                Risk:Reward Distribution
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                How your R:R ratios are distributed
              </p>
            </div>
          </div>

          {filteredTrades.length === 0 ? (
            <div className="flex h-[230px] items-center justify-center text-[13px] font-medium text-slate-400">
              No trades in this period.
            </div>
          ) : (
            <RiskRewardDistributionChart items={rrBuckets} />
          )}
        </section>
      </div>

      {/* Payout Trend + Payouts by Firm */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_300px]">
        <section className="payout-card rounded-2xl border border-[#d6f0cb] bg-gradient-to-b from-[#e4f9da] via-[#f5fcf1] to-white p-5 hover:border-[#86efac]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#d7f5e5] text-[#0ec493]">
              <DollarSign className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                Payout Trend
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                Monthly payout income over time
              </p>
            </div>
          </div>

          {monthlyPayoutTrend.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-[13px] font-medium text-slate-400">
              No payout data yet
            </div>
          ) : (
            <div className="mt-5 flex h-[220px] items-end gap-3 overflow-x-auto pb-1">
              {(() => {
                const maxVal = Math.max(
                  ...monthlyPayoutTrend.map((m) => m.total),
                  1
                );
                return monthlyPayoutTrend.map((item) => {
                  const pct = Math.max(12, Math.round((item.total / maxVal) * 100));
                  return (
                    <div
                      key={item.month}
                      className="flex min-w-[64px] flex-1 flex-col items-center gap-2"
                    >
                      <span className="text-[11px] font-bold text-[#059669] tabular-nums">
                        {formatUsd(item.total)}
                      </span>
                      <div className="flex h-36 w-full items-end rounded-xl bg-emerald-100/55 p-1">
                        <div
                          className="w-full rounded-lg bg-[#059669] transition-all"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">
                        {item.month}
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </section>

        <section className="payout-card rounded-2xl border border-[#e3dbfc] bg-gradient-to-b from-[#ede8ff] via-[#f8f6ff] to-white p-5 hover:border-[#c4b5fd]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#dceef7] text-[#0ec493]">
              <Briefcase className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                Payouts by Firm
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                Income distribution across firms
              </p>
            </div>
          </div>

          {payoutsByFirm.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-[13px] font-medium text-slate-400">
              No payout data yet
            </div>
          ) : (
            <div className="mt-5 space-y-3.5">
              {payoutsByFirm.map((item) => {
                const pct =
                  totalPayoutsUsd > 0
                    ? Math.round((item.total / totalPayoutsUsd) * 100)
                    : 0;
                return (
                  <div key={item.firm} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[12.5px]">
                      <span className="truncate font-bold text-[#0f1728]">
                        {item.firm}
                      </span>
                      <span className="shrink-0 font-bold text-[#059669] tabular-nums">
                        {formatUsd(item.total)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-100/80">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#12d6a0] to-[#10b981]"
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Monthly PnL + Trade Extremes / Journal & Accounts / Accounts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <section className="payout-card rounded-2xl border border-[#bceee0] bg-gradient-to-b from-[#d1faee] via-[#effcf8] to-white p-5 hover:border-[#7ee2c4]">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#d7f5e5] text-[#0ec493]">
              <BarChart3 className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                Monthly PnL
              </h2>
              <p className="text-[11.5px] font-medium text-slate-400">
                Month-over-month performance
              </p>
            </div>
          </div>

          {monthlyPnlSeries.length === 0 ? (
            <div className="flex h-[265px] items-center justify-center text-[13px] font-medium text-slate-400">
              No monthly trade data yet.
            </div>
          ) : (
            <MonthlyPnlChart items={monthlyPnlSeries} />
          )}
        </section>

        <div className="flex flex-col gap-4">
          {/* Trade Extremes */}
          <section className="payout-card rounded-2xl border border-[#d5f5e9] bg-gradient-to-b from-[#e6edff] via-[#f4f7ff] to-white p-4 hover:border-[#a7f3d0]">
            <h2 className="text-[13px] font-extrabold tracking-[-0.01em] text-[#0f1728]">
              Trade Extremes
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[#bceee0] bg-[#dff7ef]/80 p-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-slate-500">
                  Best Trade
                </p>
                <p className="mt-1.5 text-[15px] font-extrabold text-[#059669] tabular-nums">
                  +{formatUsd(bestTradeUsd)}
                </p>
              </div>
              <div className="rounded-xl border border-rose-200/80 bg-[#f9eaec]/85 p-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-slate-500">
                  Worst Trade
                </p>
                <p className="mt-1.5 text-[15px] font-extrabold text-rose-600 tabular-nums">
                  -{formatUsd(Math.abs(worstTradeUsd))}
                </p>
              </div>
            </div>
          </section>

          {/* Journal & Accounts */}
          <section className="payout-card rounded-2xl border border-[#f8e1ba] bg-gradient-to-b from-[#feeed4] via-[#fffaf0] to-white p-4 hover:border-[#fcd34d]">
            <h2 className="text-[13px] font-extrabold tracking-[-0.01em] text-[#0f1728]">
              Journal &amp; Accounts
            </h2>
            <dl className="mt-3 space-y-2.5 text-[12.5px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-2 font-medium text-slate-600">
                  <Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  <span>Journal Streak</span>
                </dt>
                <dd className="font-extrabold text-[#0f1728] tabular-nums">
                  0 days
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-2 font-medium text-slate-600">
                  <BookOpen className="h-3.5 w-3.5 text-[#0ec493]" aria-hidden="true" />
                  <span>Journal Entries</span>
                </dt>
                <dd className="font-extrabold text-[#0f1728] tabular-nums">
                  {journalEntriesCount}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-2 font-medium text-slate-600">
                  <DollarSign className="h-3.5 w-3.5 text-[#0ec493]" aria-hidden="true" />
                  <span>Pending Payouts</span>
                </dt>
                <dd className="font-extrabold text-amber-600 tabular-nums">
                  {formatUsd(pendingPayoutsUsd)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Accounts */}
          <section className="payout-card rounded-2xl border border-[#d6f0cb] bg-gradient-to-b from-[#e4f9da] via-[#f5fcf1] to-white p-4 hover:border-[#86efac]">
            <h2 className="text-[13px] font-extrabold tracking-[-0.01em] text-[#0f1728]">
              Accounts
            </h2>
            {displayedAccounts.length === 0 ? (
              <p className="mt-3 text-[12px] font-medium text-slate-400">
                No accounts in this category.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {displayedAccounts.map((acc) => {
                  const isPos = acc.pnl >= 0;
                  return (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-emerald-900/[0.08] bg-white/55 px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-extrabold text-[#0f1728]">
                          {acc.name}
                        </p>
                        <p className="text-[11px] font-medium text-slate-500">
                          {acc.tradesCount}{" "}
                          {acc.tradesCount === 1 ? "trade" : "trades"} ·{" "}
                          {acc.status}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-[12.5px] font-extrabold tabular-nums ${
                          isPos ? "text-[#059669]" : "text-rose-600"
                        }`}
                      >
                        {formatSignedPnl(acc.pnl)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Recent Trades */}
      <section className="payout-card overflow-hidden rounded-2xl border border-[#e3dbfc] bg-gradient-to-b from-[#ede8ff] via-[#f8f6ff] to-white hover:border-[#c4b5fd]">
        <div className="flex items-center gap-3 px-5 pt-5 pb-3">
          <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#dff7ec] text-[#0ec493]">
            <BookOpen className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-[14px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
              Recent Trades
            </h2>
            <p className="text-[11.5px] font-medium text-slate-400">
              Your latest 20 trade entries
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-emerald-900/[0.06] text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                <th className="px-5 py-2.5">Date</th>
                <th className="px-4 py-2.5">Symbol</th>
                <th className="px-4 py-2.5">Direction</th>
                <th className="px-4 py-2.5">Session</th>
                <th className="px-4 py-2.5">Grade</th>
                <th className="px-4 py-2.5">R:R</th>
                <th className="px-4 py-2.5">Outcome</th>
                <th className="px-5 py-2.5 text-right">PNL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/[0.05]">
              {filteredTrades.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-10 text-center text-[13px] font-medium text-slate-400"
                  >
                    No trades in this period.
                  </td>
                </tr>
              ) : (
                filteredTrades.slice(0, 20).map((t) => {
                  const isBuy = t.direction === "BUY";
                  const rrVal = t.slPips > 0 ? t.tpPips / t.slPips : 0;
                  const rrText = `1:${Number(rrVal.toFixed(2))}`;
                  const gradeUpper = (t.grade || "C").trim().toUpperCase();
                  const gradeCls =
                    gradeUpper === "A+" || gradeUpper === "A"
                      ? "bg-[#d5f5e9] text-[#059669]"
                      : gradeUpper === "B"
                        ? "bg-[#e8efff] text-[#5b74e8]"
                        : gradeUpper === "C" || gradeUpper === "D"
                          ? "bg-slate-100 text-slate-600"
                          : "bg-rose-50 text-rose-700";

                  const outcomeCls =
                    t.status === "WIN"
                      ? "bg-[#d5f5e9] text-[#059669]"
                      : t.status === "LOSS"
                        ? "bg-rose-50 text-rose-700"
                        : t.status === "BE"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-[#e8efff] text-[#5b74e8]";

                  return (
                    <tr
                      key={t.id}
                      className="transition-colors hover:bg-white/65"
                    >
                      <td className="px-5 py-3 text-slate-500 tabular-nums">
                        {t.tradedAt.slice(0, 10)}
                      </td>
                      <th scope="row" className="px-4 py-3 font-extrabold text-[#0f1728]">
                        {t.symbol}
                      </th>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11.5px] font-bold ${
                            isBuy
                              ? "bg-[#d5f5e9] text-[#059669]"
                              : "bg-rose-50 text-rose-600"
                          }`}
                        >
                          {isBuy ? (
                            <ArrowUpRight className="h-3 w-3" strokeWidth={2.4} aria-hidden="true" />
                          ) : (
                            <ArrowDownRight className="h-3 w-3" strokeWidth={2.4} aria-hidden="true" />
                          )}
                          <span>{isBuy ? "Buy" : "Sell"}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{t.session}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-extrabold ${gradeCls}`}
                        >
                          {gradeUpper}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-600 tabular-nums">
                        {rrText}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${outcomeCls}`}
                        >
                          {t.status === "WIN" ? (
                            <ArrowUpRight className="h-3 w-3" strokeWidth={2.4} aria-hidden="true" />
                          ) : t.status === "LOSS" ? (
                            <ArrowDownRight className="h-3 w-3" strokeWidth={2.4} aria-hidden="true" />
                          ) : null}
                          <span>{t.status}</span>
                        </span>
                      </td>
                      <td
                        className={`px-5 py-3 text-right font-extrabold tabular-nums ${
                          t.pnlUsd > 0
                            ? "text-[#059669]"
                            : t.pnlUsd < 0
                              ? "text-rose-600"
                              : "text-slate-600"
                        }`}
                      >
                        {formatSignedPnl(t.pnlUsd)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
