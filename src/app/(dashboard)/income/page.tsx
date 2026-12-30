import Link from "next/link";
import {
  ArrowDownWideNarrow,
  CalendarDays,
  CircleDollarSign,
  CreditCard,
  Filter,
  Landmark,
  Wallet,
} from "lucide-react";
import { IncomeAnalytics } from "@/components/finance/IncomeAnalytics";
import { IncomeReports } from "@/components/finance/IncomeReports";
import type { IncomeReportEntry } from "@/components/finance/IncomeReports";
import { AddTransactionButton } from "@/components/finance/AddTransactionButton";
import { TransactionTable } from "@/components/finance/TransactionTable";
import { requireUser } from "@/lib/auth";
import { resolveDateFilter } from "@/lib/date-range";
import { formatUsd } from "@/lib/format";
import { getFilteredTransactions, getUserCategoriesAndMeta } from "@/lib/queries";

interface IncomePageParams {
  from?: string;
  to?: string;
  categoryId?: string;
  minAmount?: string;
  maxAmount?: string;
  paymentMethod?: string;
  sort?: string;
}

function parseDate(value: string | undefined): string | null {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === value ? value : null;
}

function parseAmount(value: string | undefined): number | undefined | null {
  if (value === undefined || value === "") return undefined;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

function sumIncome(
  rows: { amountUsd: number; occurredAt: string }[],
  matches: (date: string) => boolean
) {
  return rows.reduce(
    (total, row) => total + (matches(row.occurredAt.slice(0, 10)) ? row.amountUsd : 0),
    0
  );
}

export default async function IncomePage({
  searchParams,
}: {
  searchParams: Promise<IncomePageParams>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const [{ categories, knownGyms }, allIncomeRows] = await Promise.all([
    getUserCategoriesAndMeta(user.id),
    getFilteredTransactions(
      user.id,
      resolveDateFilter({ period: "all" }),
      { kind: "INCOME" }
    ),
  ]);

  const incomeCategories = categories.filter((category) => category.kind === "INCOME");
  const categoryIds = new Set(incomeCategories.map((category) => category.id));
  const subCategoryOptions = incomeCategories.flatMap((category) =>
    category.subCategories.map((subCategory) => ({
      id: subCategory.id,
      name: subCategory.name,
    }))
  );
  const errors: string[] = [];

  const from = parseDate(params.from);
  const to = parseDate(params.to);
  if (params.from && !from) errors.push("Enter a valid From Date.");
  if (params.to && !to) errors.push("Enter a valid To Date.");
  if (from && to && from > to) errors.push("From Date must be on or before To Date.");

  const minAmount = parseAmount(params.minAmount);
  const maxAmount = parseAmount(params.maxAmount);
  if (minAmount === null) errors.push("Minimum amount must be a non-negative number.");
  if (maxAmount === null) errors.push("Maximum amount must be a non-negative number.");
  const amountRangeInvalid =
    minAmount !== null &&
    maxAmount !== null &&
    minAmount !== undefined &&
    maxAmount !== undefined &&
    minAmount > maxAmount;
  if (amountRangeInvalid) {
    errors.push("Minimum amount cannot exceed Maximum amount.");
  }

  let categoryId: string | undefined;
  let subCategoryId: string | undefined;
  let selectedCategoryFilter = "";
  const categoryFilter = params.categoryId?.trim() ?? "";
  if (categoryFilter.startsWith("category:")) {
    const id = categoryFilter.slice("category:".length);
    if (categoryIds.has(id)) {
      categoryId = id;
      selectedCategoryFilter = categoryFilter;
    }
  } else if (categoryFilter.startsWith("subcategory:")) {
    const id = categoryFilter.slice("subcategory:".length);
    if (subCategoryOptions.some((subCategory) => subCategory.id === id)) {
      subCategoryId = id;
      selectedCategoryFilter = categoryFilter;
    }
  } else if (categoryIds.has(categoryFilter)) {
    categoryId = categoryFilter;
    selectedCategoryFilter = `category:${categoryFilter}`;
  }
  if (categoryFilter && !selectedCategoryFilter) {
    errors.push("Choose one of your Income categories or sources.");
  }

  const paymentMethod = params.paymentMethod?.trim();
  if (paymentMethod && paymentMethod.length > 40) {
    errors.push("Payment Method must be 40 characters or fewer.");
  }
  const sort = params.sort === "oldest" ? "oldest" : "newest";
  if (params.sort && params.sort !== "oldest" && params.sort !== "newest") {
    errors.push("Choose Newest or Oldest sorting.");
  }

  const safeFrom = from && (!to || from <= to) ? from : undefined;
  const safeTo = to && (!from || from <= to) ? to : undefined;
  const safeMin = minAmount === null || amountRangeInvalid ? undefined : minAmount;
  const safeMax = maxAmount === null || amountRangeInvalid ? undefined : maxAmount;
  const safePaymentMethod =
    paymentMethod && paymentMethod.length <= 40 ? paymentMethod : undefined;

  const filteredRows = allIncomeRows
    .filter((row) => {
      const date = row.occurredAt.slice(0, 10);
      if (safeFrom && date < safeFrom) return false;
      if (safeTo && date > safeTo) return false;
      if (categoryId && row.categoryId !== categoryId) return false;
      if (subCategoryId && row.subCategoryId !== subCategoryId) return false;
      if (safeMin !== undefined && row.amountUsd < safeMin) return false;
      if (safeMax !== undefined && row.amountUsd > safeMax) return false;
      if (safePaymentMethod && row.paymentMethod?.trim() !== safePaymentMethod) return false;
      return true;
    })
    .sort((a, b) =>
      sort === "oldest"
        ? a.occurredAt.localeCompare(b.occurredAt)
        : b.occurredAt.localeCompare(a.occurredAt)
    );

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const currentYear = now.getUTCFullYear();
  const currentMonth = `${currentYear}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const firstDayOfWeek = new Date(
    Date.UTC(currentYear, now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7))
  )
    .toISOString()
    .slice(0, 10);
  const lastMonthDate = new Date(Date.UTC(currentYear, now.getUTCMonth() - 1, 1));
  const lastMonth = `${lastMonthDate.getUTCFullYear()}-${String(lastMonthDate.getUTCMonth() + 1).padStart(2, "0")}`;

  const totalLifetime = allIncomeRows.reduce((total, row) => total + row.amountUsd, 0);
  const todayIncome = sumIncome(allIncomeRows, (date) => date === today);
  const weekIncome = sumIncome(allIncomeRows, (date) => date >= firstDayOfWeek && date <= today);
  const monthIncome = sumIncome(allIncomeRows, (date) => date.startsWith(currentMonth));
  const lastMonthIncome = sumIncome(allIncomeRows, (date) => date.startsWith(lastMonth));
  const yearIncome = sumIncome(allIncomeRows, (date) => date.startsWith(String(currentYear)));

  const monthlyTotals = new Map<string, number>();
  const yearTotals = new Map<number, number>();
  const sourceTotals = new Map<
    string,
    { id: string; name: string; color: string; total: number }
  >();

  for (const row of allIncomeRows) {
    const monthKey = row.occurredAt.slice(0, 7);
    monthlyTotals.set(monthKey, (monthlyTotals.get(monthKey) ?? 0) + row.amountUsd);

    const year = Number(monthKey.slice(0, 4));
    yearTotals.set(year, (yearTotals.get(year) ?? 0) + row.amountUsd);

    const sourceId = row.subCategoryId
      ? `subcategory:${row.subCategoryId}`
      : `category:${row.categoryId}`;
    const source = sourceTotals.get(sourceId) ?? {
      id: sourceId,
      name: row.subCategoryName || row.categoryName,
      color: row.categoryColor || "var(--accent)",
      total: 0,
    };
    source.total += row.amountUsd;
    sourceTotals.set(sourceId, source);
  }

  const monthlyIncome = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(Date.UTC(currentYear, now.getUTCMonth() - 11 + index, 1));
    const key = date.toISOString().slice(0, 7);
    return {
      label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date),
      value: monthlyTotals.get(key) ?? 0,
    };
  });

  const chartYears = Array.from(new Set([...yearTotals.keys(), currentYear]))
    .sort((a, b) => a - b)
    .slice(-8);
  const yearlyIncome = chartYears.map((year) => ({
    label: String(year),
    value: yearTotals.get(year) ?? 0,
  }));

  const lifetimeTotal = totalLifetime || 0;
  const sources = Array.from(sourceTotals.values())
    .map((source) => ({
      ...source,
      share: lifetimeTotal > 0 ? (source.total / lifetimeTotal) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);
  const highestSource = sources[0] ?? null;

  const paymentMethods = Array.from(
    new Set(
      allIncomeRows
        .map((row) => row.paymentMethod?.trim())
        .filter((method): method is string => Boolean(method))
    )
  ).sort((a, b) => a.localeCompare(b));

  const reportRows: IncomeReportEntry[] = allIncomeRows.map((row) => ({
    id: row.id,
    title: row.title,
    categoryName: row.subCategoryName || row.categoryName,
    amountUsd: row.amountUsd,
    occurredAt: row.occurredAt,
    paymentMethod: row.paymentMethod,
    notes: row.notes,
  }));

  return (
    <div className="space-y-5">
      <header className="pf-card pf-card-hover flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
        <div>
          <h1 className="font-bold tracking-tight">Income Overview</h1>
          <p className="mt-0.5 text-[var(--muted)]">
            Track income, compare sources, and review your financial progress.
          </p>
        </div>
        <AddTransactionButton
          categories={categories}
          defaultDomain="INCOME"
          knownGyms={knownGyms}
          label="Add Income"
        />
      </header>

      <section aria-label="Income overview" className="mt-16 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { label: "Total Income (Lifetime)", amount: totalLifetime, color: "mint", icon: CircleDollarSign },
          { label: "Today's Income", amount: todayIncome, color: "blue", icon: CalendarDays },
          { label: "This Week's Income", amount: weekIncome, color: "cyan", icon: ArrowDownWideNarrow },
          { label: "This Month's Income", amount: monthIncome, color: "purple", icon: Wallet },
          { label: "Last Month's Income", amount: lastMonthIncome, color: "peach", icon: CreditCard },
          { label: "Yearly Income", amount: yearIncome, color: "lime", icon: Landmark },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.label}
              className={`kpi-pastel-${card.color} pf-card-hover rounded-2xl border border-[var(--border)] p-4`}
            >
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface)]/70 text-[var(--accent)]">
                <Icon className="h-4 w-4" />
              </div>
              <p className="truncate text-[11.5px] font-bold">{card.label}</p>
              <p className="mt-2 font-sans text-[22px] font-bold leading-tight tracking-tight tabular-nums">
                {formatUsd(card.amount)}
              </p>
              <p className="mt-1.5 truncate text-[10.5px] text-[var(--muted)]">
                {card.label === "Total Income (Lifetime)" ? "All recorded income" : "USD"}
              </p>
            </article>
          );
        })}
      </section>

      <IncomeAnalytics
        monthlyIncome={monthlyIncome}
        yearlyIncome={yearlyIncome}
        sources={sources}
        highestSource={highestSource}
        thisMonth={monthIncome}
        lastMonth={lastMonthIncome}
      />

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Filter className="h-5 w-5 text-[var(--accent)]" />
          <h2>Advanced Filters</h2>
        </div>
        {errors.length > 0 ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
          >
            {errors.map((error) => <p key={error}>{error}</p>)}
          </div>
        ) : null}
        <form action="/income" method="GET" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-1">
            <label htmlFor="income-from" className="block text-xs font-medium text-[var(--muted)]">
              From Date
            </label>
            <input id="income-from" name="from" type="date" defaultValue={params.from ?? ""} className="pf-input" />
          </div>
          <div className="space-y-1">
            <label htmlFor="income-to" className="block text-xs font-medium text-[var(--muted)]">
              To Date
            </label>
            <input id="income-to" name="to" type="date" defaultValue={params.to ?? ""} className="pf-input" />
          </div>
          <div className="space-y-1">
            <label htmlFor="income-category" className="block text-xs font-medium text-[var(--muted)]">
              Category
            </label>
            <select
              id="income-category"
              name="categoryId"
              defaultValue={selectedCategoryFilter}
              className="pf-input"
            >
              <option value="">All Income Categories</option>
              {incomeCategories.map((category) => (
                <optgroup key={category.id} label={category.name}>
                  <option value={`category:${category.id}`}>All {category.name}</option>
                  {category.subCategories.map((subCategory) => (
                    <option key={subCategory.id} value={`subcategory:${subCategory.id}`}>
                      {subCategory.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="income-payment-method" className="block text-xs font-medium text-[var(--muted)]">
              Payment Method
            </label>
            <select
              id="income-payment-method"
              name="paymentMethod"
              defaultValue={safePaymentMethod ?? ""}
              className="pf-input"
            >
              <option value="">All Payment Methods</option>
              {paymentMethods.map((method) => <option key={method} value={method}>{method}</option>)}
              {safePaymentMethod && !paymentMethods.includes(safePaymentMethod) ? (
                <option value={safePaymentMethod}>{safePaymentMethod}</option>
              ) : null}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="income-min" className="block text-xs font-medium text-[var(--muted)]">
              Minimum Amount (USD)
            </label>
            <input
              id="income-min"
              name="minAmount"
              type="number"
              min="0"
              step="0.01"
              defaultValue={params.minAmount ?? ""}
              placeholder="No minimum"
              className="pf-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="income-max" className="block text-xs font-medium text-[var(--muted)]">
              Maximum Amount (USD)
            </label>
            <input
              id="income-max"
              name="maxAmount"
              type="number"
              min="0"
              step="0.01"
              defaultValue={params.maxAmount ?? ""}
              placeholder="No maximum"
              className="pf-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="income-sort" className="block text-xs font-medium text-[var(--muted)]">
              Sort by
            </label>
            <select id="income-sort" name="sort" defaultValue={sort} className="pf-input">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="pf-btn-primary min-h-11 flex-1 rounded-xl px-4 py-2 text-sm font-semibold">
              Apply Filters
            </button>
            <Link
              href="/income"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2>Latest Transactions</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {filteredRows.length} income transaction{filteredRows.length === 1 ? "" : "s"} ·{" "}
              {formatUsd(filteredRows.reduce((total, row) => total + row.amountUsd, 0))} in view
            </p>
          </div>
        </div>
        <TransactionTable
          rows={filteredRows}
          categories={categories}
          knownGyms={knownGyms}
          caption="Filtered income transactions"
          emptyMessage="No income transactions match these filters."
        />
      </section>

      <IncomeReports rows={reportRows} today={today} />
    </div>
  );
}
