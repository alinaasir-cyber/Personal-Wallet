import { BarChart3, CalendarDays, TrendingUp } from "lucide-react";
import { formatUsd } from "@/lib/format";

export interface IncomeChartPoint {
  label: string;
  value: number;
}

export interface IncomeSource {
  id: string;
  name: string;
  color: string;
  total: number;
  share: number;
}

interface IncomeAnalyticsProps {
  monthlyIncome: IncomeChartPoint[];
  yearlyIncome: IncomeChartPoint[];
  sources: IncomeSource[];
  highestSource: IncomeSource | null;
  thisMonth: number;
  lastMonth: number;
}

function IncomeBarChart({
  title,
  points,
  icon,
}: {
  title: string;
  points: IncomeChartPoint[];
  icon: React.ReactNode;
}) {
  const maxValue = Math.max(...points.map((point) => point.value), 1);

  return (
    <section className="pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="mb-5 flex items-center gap-2">
        {icon}
        <h2>{title}</h2>
      </div>
      {points.length === 0 ? (
        <p className="rounded-xl bg-[var(--surface-muted)] p-5 text-center text-sm text-[var(--muted)]">
          No income data available yet.
        </p>
      ) : (
        <div className="grid grid-flow-col auto-cols-fr items-end gap-2 overflow-x-auto">
          {points.map((point) => {
            const height = point.value > 0 ? Math.max((point.value / maxValue) * 100, 5) : 2;
            return (
              <div
                key={point.label}
                className="flex min-w-8 flex-col items-center gap-2"
                title={`${point.label}: ${formatUsd(point.value)}`}
              >
                <span className="max-w-full truncate text-[10px] text-[var(--muted)]">
                  {point.value > 0 ? formatUsd(point.value, true) : "$0"}
                </span>
                <div className="flex h-32 w-full items-end rounded-lg bg-[var(--surface-muted)]/70 p-1">
                  <div
                    className="w-full rounded-md bg-[var(--accent)] transition-[height] duration-300"
                    style={{ height: `${height}%`, opacity: point.value > 0 ? 0.9 : 0.28 }}
                  />
                </div>
                <span className="text-[11px] font-medium text-[var(--muted)]">
                  {point.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function IncomeAnalytics({
  monthlyIncome,
  yearlyIncome,
  sources,
  highestSource,
  thisMonth,
  lastMonth,
}: IncomeAnalyticsProps) {
  const growth =
    lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : null;
  const maxSource = Math.max(...sources.map((source) => source.total), 1);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <article className="kpi-pastel-mint pf-card rounded-2xl border border-emerald-200/70 p-5 dark:border-emerald-800/40">
          <div className="flex items-center gap-2 text-[var(--muted)]">
            <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
            <h2>Income Growth</h2>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">
            {growth === null
              ? thisMonth > 0
                ? "New this month"
                : "No change"
              : `${growth >= 0 ? "+" : ""}${growth.toFixed(1)}%`}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {formatUsd(thisMonth)} this month · {formatUsd(lastMonth)} last month
          </p>
        </article>

        <article className="kpi-pastel-blue pf-card rounded-2xl border border-emerald-200/70 p-5 dark:border-emerald-800/40">
          <div className="flex items-center gap-2 text-[var(--muted)]">
            <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2>Highest Income Source</h2>
          </div>
          <p className="mt-3 truncate text-xl font-bold tracking-tight">
            {highestSource?.name ?? "No income source yet"}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {highestSource
              ? `${formatUsd(highestSource.total)} lifetime income`
              : "Record income to see your top source."}
          </p>
        </article>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <IncomeBarChart
          title="Monthly Income Chart"
          points={monthlyIncome}
          icon={<CalendarDays className="h-5 w-5 text-[var(--accent)]" />}
        />
        <IncomeBarChart
          title="Yearly Income Chart"
          points={yearlyIncome}
          icon={<BarChart3 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="mb-4">Category Breakdown</h2>
          {sources.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No income categories have transactions yet.</p>
          ) : (
            <>
              <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                {sources.map((source) => (
                  <span
                    key={source.id}
                    className="h-full"
                    style={{
                      width: `${source.share}%`,
                      backgroundColor: source.color,
                    }}
                    title={`${source.name}: ${source.share.toFixed(1)}%`}
                  />
                ))}
              </div>
              <ul className="space-y-3">
                {sources.map((source) => (
                  <li key={source.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: source.color }}
                      />
                      <span className="truncate">{source.name}</span>
                    </span>
                    <span className="shrink-0 text-[var(--muted)]">
                      {source.share.toFixed(1)}%
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="mb-4">Income Sources Comparison</h2>
          {sources.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Income sources will appear here after you record income.</p>
          ) : (
            <ul className="space-y-4">
              {sources.map((source) => (
                <li key={source.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{source.name}</span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatUsd(source.total)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(source.total / maxSource) * 100}%`,
                        backgroundColor: source.color,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
