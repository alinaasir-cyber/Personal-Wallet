"use client";

import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Printer } from "lucide-react";
import { formatDateShort, formatUsd } from "@/lib/format";

export interface IncomeReportEntry {
  id: string;
  title: string;
  categoryName: string;
  amountUsd: number;
  occurredAt: string;
  paymentMethod: string | null;
  notes: string | null;
}

type ReportPeriod = "daily" | "weekly" | "monthly" | "yearly" | "custom";

const REPORT_PERIODS: { id: ReportPeriod; label: string }[] = [
  { id: "daily", label: "Daily Report" },
  { id: "weekly", label: "Weekly Report" },
  { id: "monthly", label: "Monthly Report" },
  { id: "yearly", label: "Yearly Report" },
  { id: "custom", label: "Custom Date Report" },
];

function getReportRange(period: Exclude<ReportPeriod, "custom">, today: string) {
  const date = new Date(`${today}T00:00:00.000Z`);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  if (period === "daily") return { from: today, to: today, label: "Today" };

  if (period === "weekly") {
    const mondayOffset = (date.getUTCDay() + 6) % 7;
    const monday = new Date(Date.UTC(year, month, day - mondayOffset));
    return {
      from: monday.toISOString().slice(0, 10),
      to: today,
      label: "This week",
    };
  }

  if (period === "monthly") {
    return {
      from: new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10),
      to: today,
      label: "This month",
    };
  }

  return {
    from: `${year}-01-01`,
    to: today,
    label: `Year to date (${year})`,
  };
}

function csvCell(value: string | number) {
  const text = String(value);
  const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function IncomeReports({
  rows,
  today,
}: {
  rows: IncomeReportEntry[];
  today: string;
}) {
  const [period, setPeriod] = useState<ReportPeriod>("monthly");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [appliedCustomRange, setAppliedCustomRange] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);

  const range = useMemo(() => {
    if (period !== "custom") return getReportRange(period, today);
    if (!appliedCustomRange) return null;
    return {
      ...appliedCustomRange,
      label: `${appliedCustomRange.from} – ${appliedCustomRange.to}`,
    };
  }, [period, today, appliedCustomRange]);

  const reportRows = useMemo(() => {
    if (!range) return [];
    return rows.filter((row) => {
      const date = row.occurredAt.slice(0, 10);
      return date >= range.from && date <= range.to;
    });
  }, [range, rows]);

  const reportTotal = reportRows.reduce((total, row) => total + row.amountUsd, 0);

  const applyCustomRange = () => {
    if (!customFrom || !customTo) {
      setRangeError("Choose both a start date and an end date.");
      return;
    }
    if (customFrom > customTo) {
      setRangeError("Start date must be on or before the end date.");
      return;
    }
    setRangeError(null);
    setAppliedCustomRange({ from: customFrom, to: customTo });
  };

  const exportCsv = () => {
    if (!range) return;
    const headings = ["Date", "Income Title", "Category", "Amount USD", "Payment Method", "Description"];
    const lines = [
      headings,
      ...reportRows.map((row) => [
        row.occurredAt.slice(0, 10),
        row.title,
        row.categoryName,
        row.amountUsd.toFixed(2),
        row.paymentMethod ?? "",
        row.notes ?? "",
      ]),
      ["", "", "Total", reportTotal.toFixed(2), "", ""],
    ];
    const csv = `\uFEFF${lines.map((line) => line.map(csvCell).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `income-report-${range.from}-to-${range.to}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="income-report-print pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2>Income Reports</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Review and export income for a selected period.
          </p>
        </div>
        <div className="flex flex-wrap gap-2" data-no-print>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!range}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm font-semibold hover:border-[var(--accent)] disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-[var(--accent)]" />
            Export Excel (CSV)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!range}
            className="pf-btn-primary inline-flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold disabled:opacity-50"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>
      </div>

      <div className="mb-5 space-y-3" data-no-print>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Report period">
          {REPORT_PERIODS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setPeriod(item.id);
                setRangeError(null);
              }}
              aria-pressed={period === item.id}
              className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                period === item.id
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--foreground)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {period === "custom" ? (
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <label htmlFor="income-report-from" className="block text-xs font-medium text-[var(--muted)]">
                From Date
              </label>
              <input
                id="income-report-from"
                type="date"
                value={customFrom}
                onChange={(event) => setCustomFrom(event.target.value)}
                className="pf-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="income-report-to" className="block text-xs font-medium text-[var(--muted)]">
                To Date
              </label>
              <input
                id="income-report-to"
                type="date"
                value={customTo}
                onChange={(event) => setCustomTo(event.target.value)}
                className="pf-input"
              />
            </div>
            <button
              type="button"
              onClick={applyCustomRange}
              className="pf-btn-primary min-h-11 rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Generate Report
            </button>
          </div>
        ) : null}
        {rangeError ? (
          <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
            {rangeError}
          </p>
        ) : null}
      </div>

      {range ? (
        <>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                {period === "custom" ? "Custom Date Report" : `${period} income report`}
              </p>
              <p className="mt-1 text-sm font-medium">{range.label}</p>
              <p className="text-xs text-[var(--muted)]">
                {formatDateShort(`${range.from}T00:00:00.000Z`)} – {formatDateShort(`${range.to}T00:00:00.000Z`)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                {reportRows.length} transaction{reportRows.length === 1 ? "" : "s"}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums">{formatUsd(reportTotal)}</p>
            </div>
          </div>

          {reportRows.length === 0 ? (
            <p className="rounded-xl bg-[var(--surface-muted)] p-5 text-center text-sm text-[var(--muted)]">
              No income was recorded during this period.
            </p>
          ) : (
            <div className="max-h-96 overflow-auto">
              <table className="pf-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Income Title</th>
                    <th>Category</th>
                    <th>Payment Method</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {reportRows.map((row) => (
                    <tr key={row.id}>
                      <td className="whitespace-nowrap">{formatDateShort(row.occurredAt)}</td>
                      <th scope="row">{row.title}</th>
                      <td>{row.categoryName}</td>
                      <td>{row.paymentMethod || "—"}</td>
                      <td className="whitespace-nowrap font-semibold text-[var(--accent)]">
                        {formatUsd(row.amountUsd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <p className="rounded-xl bg-[var(--surface-muted)] p-5 text-center text-sm text-[var(--muted)]">
          Choose a valid custom date range to generate the report.
        </p>
      )}
      <p className="mt-4 flex items-center gap-1.5 text-xs text-[var(--muted)]" data-no-print>
        <Download className="h-3.5 w-3.5" />
        CSV files open in Excel and other spreadsheet apps.
      </p>
    </section>
  );
}
