import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Coins,
  PiggyBank,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { ActivePeriodBadge } from "@/components/finance/ActivePeriodBadge";
import { AddTransactionButton } from "@/components/finance/AddTransactionButton";
import {
  DailyBreakdownEntry,
  MonthlyChartDatum,
  MonthlyPerformanceChart,
} from "@/components/finance/MonthlyPerformanceChart";
import { TransactionTable } from "@/components/finance/TransactionTable";
import { requireUser } from "@/lib/auth";
import { buildPortfolioPositions, getLiveCryptoPrices } from "@/lib/crypto";
import { DateFilterParams } from "@/lib/date-range";
import { formatCryptoPrice, formatPercent, formatUsd } from "@/lib/format";
import { getActiveDateFilter } from "@/lib/period-cookie";
import { prisma } from "@/lib/prisma";
import { getFilteredTransactions, getUserCategoriesAndMeta } from "@/lib/queries";

const MONTH_SHORT = [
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

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<DateFilterParams & { chartYear?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const filter = await getActiveDateFilter(params);

  const currentYear = new Date().getFullYear();
  const requestedChartYear = Number(params.chartYear);
  const chartYear =
    Number.isInteger(requestedChartYear) &&
    requestedChartYear >= 2000 &&
    requestedChartYear <= 2100
      ? requestedChartYear
      : currentYear;

  const yearStart = new Date(Date.UTC(chartYear, 0, 1, 0, 0, 0, 0));
  const yearEnd = new Date(Date.UTC(chartYear, 11, 31, 23, 59, 59, 999));

  const [
    { categories, availableYears, knownGyms },
    transactions,
    allTrades,
    yearTransactions,
  ] = await Promise.all([
    getUserCategoriesAndMeta(user.id),
    getFilteredTransactions(user.id, filter),
    prisma.cryptoTrade.findMany({
      where: { userId: user.id },
      orderBy: { occurredAt: "desc" },
    }),
    prisma.transaction.findMany({
      where: {
        userId: user.id,
        occurredAt: { gte: yearStart, lte: yearEnd },
      },
      include: { category: { select: { name: true } } },
      orderBy: { occurredAt: "asc" },
    }),
  ]);

  const priceMap = await getLiveCryptoPrices(allTrades);
  const positions = buildPortfolioPositions(allTrades, priceMap).filter(
    (p) => p.quantityHeld > 0
  );

  let totalIncome = 0;
  let totalExpenses = 0;
  let totalInvestedInPeriod = 0;

  const categoryTotals = new Map<
    string,
    { id: string; name: string; color: string; domain: string; kind: string; total: number }
  >();

  for (const tx of transactions) {
    if (tx.kind === "INCOME") totalIncome += tx.amountUsd;
    else if (tx.kind === "EXPENSE") totalExpenses += tx.amountUsd;
    else if (tx.kind === "INVESTMENT") totalInvestedInPeriod += tx.amountUsd;

    const existing = categoryTotals.get(tx.categoryId) ?? {
      id: tx.categoryId,
      name: tx.categoryName,
      color: tx.categoryColor,
      domain: tx.categoryDomain,
      kind: tx.kind,
      total: 0,
    };
    existing.total += tx.amountUsd;
    categoryTotals.set(tx.categoryId, existing);
  }

  const netCashflow = totalIncome - totalExpenses - totalInvestedInPeriod;
  const livePortfolioValue = positions.reduce(
    (sum, p) => sum + (p.currentValueUsd ?? p.costBasisUsd),
    0
  );
  const portfolioCostBasis = positions.reduce((sum, p) => sum + p.costBasisUsd, 0);
  const portfolioPnl = livePortfolioValue - portfolioCostBasis;
  const portfolioPnlPct =
    portfolioCostBasis > 0 ? (portfolioPnl / portfolioCostBasis) * 100 : 0;

  // Build 12-month bar chart data + daily breakdown for chartYear
  const monthBuckets: MonthlyChartDatum[] = MONTH_SHORT.map((label, idx) => ({
    monthIndex: idx,
    monthLabel: label,
    monthKey: `${chartYear}-${String(idx + 1).padStart(2, "0")}`,
    expensesUsd: 0,
    incomeUsd: 0,
    investmentsUsd: 0,
    days: [],
  }));

  const dayMaps = Array.from({ length: 12 }, () => new Map<string, DailyBreakdownEntry>());

  for (const row of yearTransactions) {
    const mIdx = row.occurredAt.getUTCMonth();
    const bucket = monthBuckets[mIdx];
    const amt = Number(row.amountUsd);
    if (row.kind === "INCOME") bucket.incomeUsd += amt;
    else if (row.kind === "INVESTMENT") bucket.investmentsUsd += amt;
    else bucket.expensesUsd += amt;

    const dateKey = row.occurredAt.toISOString().slice(0, 10);
    const dayMap = dayMaps[mIdx];
    const dayEntry = dayMap.get(dateKey) ?? {
      dateKey,
      totalSpent: 0,
      totalIncome: 0,
      items: [],
    };
    if (row.kind === "INCOME") dayEntry.totalIncome += amt;
    else dayEntry.totalSpent += amt;

    dayEntry.items.push({
      id: row.id,
      title: row.title,
      categoryName: row.category.name,
      kind: row.kind,
      amountUsd: amt,
    });
    dayMap.set(dateKey, dayEntry);
  }

  for (let i = 0; i < 12; i++) {
    monthBuckets[i].days = Array.from(dayMaps[i].values()).sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey)
    );
  }

  const expenseBreakdown = Array.from(categoryTotals.values())
    .filter((c) => c.kind === "EXPENSE")
    .sort((a, b) => b.total - a.total);

  const domainHref = (domain: string) => {
    switch (domain) {
      case "GYM":
        return "/gym";
      case "VACATION":
        return "/vacation";
      case "HEALTH":
        return "/health";
      case "DATE":
        return "/date";
      default:
        return "/transactions";
    }
  };

  return (
    <div className="space-y-3.5">
      <header className="pf-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="pf-text-page font-bold tracking-tight">Dashboard</h1>
            <ActivePeriodBadge label={filter.label} />
          </div>
          <p className="pf-text-body text-[var(--muted)]">
            Personal financial statistics, cashflow performance, and live crypto portfolio.
          </p>
        </div>
        <AddTransactionButton categories={categories} knownGyms={knownGyms} />
      </header>

      {/* Pastel KPI cards match the compact Forex dashboard style */}
      <section aria-label="Key metrics" className="mt-16 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        <div className="kpi-pastel-mint pf-card-hover flex flex-col items-start justify-between gap-2 rounded-2xl border border-emerald-200/70 px-2.5 py-3 dark:border-emerald-800/40 sm:flex-row sm:items-center">
          <div className="min-w-0 w-full sm:flex-1">
            <p className="truncate text-[11.5px] font-bold text-emerald-800 dark:text-emerald-300">
              Total Income
            </p>
            <p title={formatUsd(totalIncome)} className="mt-2.5 truncate font-mono text-base leading-tight font-bold tabular-nums text-[var(--foreground)] sm:text-[22px]">
              {formatUsd(totalIncome)}
            </p>
            <p className="mt-1.5 truncate text-[10.5px] leading-tight text-emerald-700/80 dark:text-emerald-300/80">
              {filter.label}
            </p>
          </div>
          <div className="flex h-8 w-8 shrink-0 self-end items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 sm:h-11 sm:w-11 sm:self-auto">
            <ArrowUpRight className="h-5 w-5" />
          </div>
        </div>

        <div className="kpi-pastel-rose pf-card-hover flex flex-col items-start justify-between gap-2 rounded-2xl border border-rose-200/70 px-2.5 py-3 dark:border-rose-800/40 sm:flex-row sm:items-center">
          <div className="min-w-0 w-full sm:flex-1">
            <p className="truncate text-[11.5px] font-bold text-rose-800 dark:text-rose-300">
              Total Expenses
            </p>
            <p title={formatUsd(totalExpenses)} className="mt-2.5 truncate font-mono text-base leading-tight font-bold tabular-nums text-[var(--foreground)] sm:text-[22px]">
              {formatUsd(totalExpenses)}
            </p>
            <p className="mt-1.5 truncate text-[10.5px] leading-tight text-rose-700/80 dark:text-rose-300/80">
              Lifestyle &amp; personal costs
            </p>
          </div>
          <div className="flex h-8 w-8 shrink-0 self-end items-center justify-center rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 sm:h-11 sm:w-11 sm:self-auto">
            <ArrowDownRight className="h-5 w-5" />
          </div>
        </div>

        <div className="kpi-pastel-cyan pf-card-hover flex flex-col items-start justify-between gap-2 rounded-2xl border border-emerald-200/70 px-2.5 py-3 dark:border-emerald-800/40 sm:flex-row sm:items-center">
          <div className="min-w-0 w-full sm:flex-1">
            <p className="truncate text-[11.5px] font-bold text-emerald-800 dark:text-emerald-300">
              Net Cashflow
            </p>
            <p title={formatUsd(netCashflow)} className="mt-2.5 truncate font-mono text-base leading-tight font-bold tabular-nums text-[var(--foreground)] sm:text-[22px]">
              {formatUsd(netCashflow)}
            </p>
            <p className="mt-1.5 truncate text-[10.5px] leading-tight text-emerald-700/80 dark:text-emerald-300/80">
              Income minus expenses &amp; buys
            </p>
          </div>
          <div className="flex h-8 w-8 shrink-0 self-end items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 sm:h-11 sm:w-11 sm:self-auto">
            <Wallet className="h-5 w-5" />
          </div>
        </div>

        <div className="kpi-pastel-blue pf-card-hover flex flex-col items-start justify-between gap-2 rounded-2xl border border-emerald-200/70 px-2.5 py-3 dark:border-emerald-800/40 sm:flex-row sm:items-center">
          <div className="min-w-0 w-full sm:flex-1">
            <p className="truncate text-[11.5px] font-bold text-emerald-800 dark:text-emerald-300">
              Crypto Portfolio (Live)
            </p>
            <p title={formatUsd(livePortfolioValue)} className="mt-2.5 truncate font-mono text-base leading-tight font-bold tabular-nums text-[var(--foreground)] sm:text-[22px]">
              {formatUsd(livePortfolioValue)}
            </p>
            <p className="mt-1.5 truncate text-[10.5px] leading-tight text-emerald-700/80 dark:text-emerald-300/80">
              {positions.length} active coin holdings
            </p>
          </div>
          <div className="flex h-8 w-8 shrink-0 self-end items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 sm:h-11 sm:w-11 sm:self-auto">
            <Coins className="h-5 w-5" />
          </div>
        </div>

        <div className="kpi-pastel-peach pf-card-hover flex flex-col items-start justify-between gap-2 rounded-2xl border border-amber-200/70 px-2.5 py-3 dark:border-amber-800/40 sm:flex-row sm:items-center">
          <div className="min-w-0 w-full sm:flex-1">
            <p className="truncate text-[11.5px] font-bold text-amber-800 dark:text-amber-300">
              Invested Cost Basis
            </p>
            <p title={formatUsd(portfolioCostBasis)} className="mt-2.5 truncate font-mono text-base leading-tight font-bold tabular-nums text-[var(--foreground)] sm:text-[22px]">
              {formatUsd(portfolioCostBasis)}
            </p>
            <p className="mt-1.5 truncate text-[10.5px] leading-tight text-amber-700/80 dark:text-amber-300/80">
              Active entry capital in crypto
            </p>
          </div>
          <div className="flex h-8 w-8 shrink-0 self-end items-center justify-center rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 sm:h-11 sm:w-11 sm:self-auto">
            <PiggyBank className="h-5 w-5" />
          </div>
        </div>

        <div className="kpi-pastel-purple pf-card-hover flex flex-col items-start justify-between gap-2 rounded-2xl border border-emerald-200/70 px-2.5 py-3 dark:border-emerald-800/40 sm:flex-row sm:items-center">
          <div className="min-w-0 w-full sm:flex-1">
            <p className="truncate text-[11.5px] font-bold text-emerald-800 dark:text-emerald-300">
              Crypto Unrealized P&amp;L
            </p>
            <p title={formatUsd(portfolioPnl)} className="mt-2.5 truncate font-mono text-base leading-tight font-bold tabular-nums text-[var(--foreground)] sm:text-[22px]">
              {formatUsd(portfolioPnl)}
            </p>
            <p className="mt-1.5 truncate text-[10.5px] leading-tight text-emerald-700/80 dark:text-emerald-300/80">
              {portfolioCostBasis > 0
                ? `${formatPercent(portfolioPnlPct)} vs entry point`
                : "No active holdings yet"}
            </p>
          </div>
          <div className="flex h-8 w-8 shrink-0 self-end items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 sm:h-11 sm:w-11 sm:self-auto">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>
      </section>

      {/* Interactive Monthly Performance Chart */}
      <MonthlyPerformanceChart
        chartYear={chartYear}
        availableYears={availableYears}
        months={monthBuckets}
      />

      {/* Breakdown Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="pf-text-subtitle font-semibold">Expense Breakdown</h2>
            <Link
              href="/categories"
              className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Manage categories →
            </Link>
          </div>
          {expenseBreakdown.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No expenses recorded in this timeframe yet.
            </p>
          ) : (
            <div className="space-y-3.5">
              {expenseBreakdown.map((cat) => {
                const pct =
                  totalExpenses > 0 ? Math.round((cat.total / totalExpenses) * 100) : 0;
                return (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <Link
                        href={domainHref(cat.domain)}
                        className="inline-flex items-center gap-2 font-medium hover:underline"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        {cat.name}
                      </Link>
                      <span className="font-mono font-semibold">
                        {formatUsd(cat.total)}{" "}
                        <span className="text-xs font-normal text-[var(--muted)]">
                          ({pct}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(pct, 3)}%`,
                          backgroundColor: cat.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="pf-text-subtitle font-semibold">Crypto Holdings (Live)</h2>
            <Link
              href="/investments"
              className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Open portfolio →
            </Link>
          </div>
          {positions.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No crypto positions yet. Record your first coin buy in Crypto &amp; Investments.
            </p>
          ) : (
            <div className="space-y-3">
              {positions.slice(0, 5).map((pos) => (
                <div
                  key={pos.coinId}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {pos.coinSymbol}{" "}
                      <span className="text-xs font-normal text-[var(--muted)]">
                        {pos.coinName}
                      </span>
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      Entry: {formatCryptoPrice(pos.avgEntryPriceUsd)} · Now:{" "}
                      {pos.currentPriceUsd !== null
                        ? formatCryptoPrice(pos.currentPriceUsd)
                        : "N/A"}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="text-sm font-semibold">
                      {formatUsd(pos.currentValueUsd ?? pos.costBasisUsd)}
                    </p>
                    {pos.unrealizedPnlPct !== null ? (
                      <p
                        className={`text-xs font-semibold ${
                          pos.unrealizedPnlPct >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatPercent(pos.unrealizedPnlPct)}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Transactions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="pf-text-section font-semibold">Recent Transactions</h2>
          <Link
            href="/transactions"
            className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
          >
            View all ({transactions.length}) →
          </Link>
        </div>
        <TransactionTable
          rows={transactions.slice(0, 10)}
          categories={categories}
          knownGyms={knownGyms}
          caption="Recent transactions"
        />
      </section>
    </div>
  );
}
