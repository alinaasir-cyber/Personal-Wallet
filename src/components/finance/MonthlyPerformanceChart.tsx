"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { formatDateShort, formatUsd } from "@/lib/format";

export interface DailyBreakdownEntry {
  dateKey: string;
  totalSpent: number;
  totalIncome: number;
  items: {
    id: string;
    title: string;
    categoryName: string;
    kind: "INCOME" | "EXPENSE" | "INVESTMENT";
    amountUsd: number;
  }[];
}

export interface MonthlyChartDatum {
  monthIndex: number; // 0-11
  monthLabel: string; // Jan..Dec
  monthKey: string; // YYYY-MM
  expensesUsd: number;
  incomeUsd: number;
  investmentsUsd: number;
  days: DailyBreakdownEntry[];
}

interface MonthlyPerformanceChartProps {
  chartYear: number;
  availableYears: number[];
  months: MonthlyChartDatum[];
}

export function MonthlyPerformanceChart({
  chartYear,
  availableYears,
  months,
}: MonthlyPerformanceChartProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | null>(null);
  const [metric, setMetric] = useState<"expenses" | "income">("expenses");

  const values = months.map((m) =>
    metric === "expenses" ? m.expensesUsd + m.investmentsUsd : m.incomeUsd
  );
  const maxVal = Math.max(...values, 1);
  const yearTotal = values.reduce((s, v) => s + v, 0);

  const selectedMonth =
    selectedMonthIdx !== null ? months[selectedMonthIdx] : null;

  const handleYearChange = (nextYear: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("chartYear", nextYear);
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-emerald-500" />
            <h2 className="text-base font-bold">
              {metric === "expenses"
                ? "Monthly Spending & Investment Performance"
                : "Monthly Income Performance"}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Click on any month to see daily breakdown
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMetric("expenses")}
              aria-pressed={metric === "expenses"}
              className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                metric === "expenses"
                  ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted)]"
              }`}
            >
              Outflows
            </button>
            <button
              type="button"
              onClick={() => setMetric("income")}
              aria-pressed={metric === "income"}
              className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                metric === "income"
                  ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted)]"
              }`}
            >
              Income
            </button>
          </div>

          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              TOTAL {chartYear}
            </p>
            <p className="font-mono text-base font-bold text-[var(--foreground)]">
              {formatUsd(yearTotal)}
            </p>
          </div>

          <label htmlFor="chart-year-select" className="visually-hidden">
            Performance year
          </label>
          <select
            id="chart-year-select"
            value={String(chartYear)}
            onChange={(e) => handleYearChange(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-sm font-semibold text-[var(--foreground)]"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 12-Month Bar Chart */}
      <div className="mt-6 grid grid-cols-6 gap-2 sm:grid-cols-12 sm:gap-3 items-end">
        {months.map((m, idx) => {
          const val = values[idx];
          const heightPct = val > 0 ? Math.max((val / maxVal) * 100, 8) : 3;
          const isSelected = selectedMonthIdx === idx;
          return (
            <button
              key={m.monthKey}
              type="button"
              onClick={() =>
                setSelectedMonthIdx(isSelected ? null : idx)
              }
              aria-pressed={isSelected}
              title={`${m.monthLabel} ${chartYear}: ${formatUsd(val)}`}
              className="group flex flex-col items-center gap-2 focus-visible:outline-none"
            >
              <span className="font-mono text-[10px] text-[var(--muted)] group-hover:text-[var(--foreground)] truncate max-w-full">
                {val > 0 ? formatUsd(val, true) : "$0"}
              </span>
              <div className="flex h-36 w-full items-end justify-center rounded-lg bg-[var(--surface-muted)]/60 p-1">
                <div
                  className={`w-full rounded-md transition-all ${
                    isSelected
                      ? metric === "expenses"
                        ? "bg-emerald-600 dark:bg-emerald-400 ring-2 ring-emerald-400/50"
                        : "bg-emerald-500 ring-2 ring-emerald-400/50"
                      : val > 0
                        ? metric === "expenses"
                          ? "bg-emerald-500/85 group-hover:bg-emerald-500"
                          : "bg-emerald-400/85 group-hover:bg-emerald-400"
                        : "bg-[var(--border)]"
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span
                className={`text-xs font-medium ${
                  isSelected
                    ? "font-bold text-emerald-600 dark:text-emerald-400"
                    : "text-[var(--muted)]"
                }`}
              >
                {m.monthLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Daily Breakdown Drill-down */}
      {selectedMonth ? (
        <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">
                {selectedMonth.monthLabel} {chartYear} — Daily Breakdown
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Income: {formatUsd(selectedMonth.incomeUsd)} · Expenses:{" "}
                {formatUsd(selectedMonth.expensesUsd)} · Crypto Buys:{" "}
                {formatUsd(selectedMonth.investmentsUsd)}
              </p>
            </div>
            <Link
              href={`/transactions?period=month&month=${selectedMonth.monthKey}`}
              className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Open month in ledger →
            </Link>
          </div>

          {selectedMonth.days.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">
              No transactions recorded in {selectedMonth.monthLabel} {chartYear}.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {selectedMonth.days.map((day) => (
                <div
                  key={day.dateKey}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{formatDateShort(`${day.dateKey}T12:00:00Z`)}</span>
                    <span className="font-mono">
                      Out: {formatUsd(day.totalSpent)}
                      {day.totalIncome > 0
                        ? ` · In: +${formatUsd(day.totalIncome)}`
                        : ""}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {day.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between text-xs text-[var(--muted)]"
                      >
                        <span className="truncate">
                          {item.title}{" "}
                          <span className="opacity-75">({item.categoryName})</span>
                        </span>
                        <span className="ml-2 shrink-0 font-mono font-medium text-[var(--foreground)]">
                          {item.kind === "INCOME" ? "+" : "-"}
                          {formatUsd(item.amountUsd)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
