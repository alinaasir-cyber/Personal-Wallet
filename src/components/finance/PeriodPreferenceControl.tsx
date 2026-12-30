"use client";

import { useState, useTransition } from "react";
import { Calendar } from "lucide-react";
import { savePeriodPreferenceAction } from "@/actions/preferences";
import { PeriodMode, ResolvedDateFilter } from "@/lib/date-range";

interface PeriodPreferenceControlProps {
  current: ResolvedDateFilter;
  availableYears: number[];
}

export function PeriodPreferenceControl({
  current,
  availableYears,
}: PeriodPreferenceControlProps) {
  const [period, setPeriod] = useState<PeriodMode>(current.period);
  const [year, setYear] = useState(String(current.year));
  const [month, setMonth] = useState(current.month);
  const [from, setFrom] = useState(current.from);
  const [to, setTo] = useState(current.to);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const modes: { id: PeriodMode; label: string; desc: string }[] = [
    { id: "all", label: "All-Time (Lifetime)", desc: "Include all years" },
    { id: "year", label: "By Year", desc: "Focus on a single year" },
    { id: "month", label: "By Month", desc: "Focus on one month" },
    { id: "custom", label: "Custom Range", desc: "Choose exact dates" },
  ];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    startTransition(async () => {
      const res = await savePeriodPreferenceAction({
        period,
        year,
        month,
        from,
        to,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setStatusMsg(res.message ?? "Saved.");
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      ) : null}

      {statusMsg ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
        >
          {statusMsg}
        </div>
      ) : null}

      <div className="grid gap-2.5 sm:grid-cols-2">
        {modes.map((m) => {
          const active = period === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setPeriod(m.id)}
              aria-pressed={active}
              className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--foreground)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              <Calendar className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="text-sm font-semibold">{m.label}</p>
                <p className="text-xs opacity-80">{m.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {period === "year" ? (
        <div className="space-y-1.5">
          <label htmlFor="pref-year" className="block text-xs font-medium text-[var(--muted)]">
            Selected Year
          </label>
          <select
            id="pref-year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="pf-input max-w-xs"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {period === "month" ? (
        <div className="space-y-1.5">
          <label htmlFor="pref-month" className="block text-xs font-medium text-[var(--muted)]">
            Selected Month
          </label>
          <input
            id="pref-month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="pf-input max-w-xs"
          />
        </div>
      ) : null}

      {period === "custom" ? (
        <div className="grid gap-3 sm:grid-cols-2 max-w-md">
          <div className="space-y-1.5">
            <label htmlFor="pref-from" className="block text-xs font-medium text-[var(--muted)]">
              From Date
            </label>
            <input
              id="pref-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="pf-input"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="pref-to" className="block text-xs font-medium text-[var(--muted)]">
              To Date
            </label>
            <input
              id="pref-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="pf-input"
            />
          </div>
        </div>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="pf-btn-primary min-h-10 rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-60"
        >
          {isPending ? "Saving..." : "Apply default period"}
        </button>
      </div>
    </form>
  );
}
