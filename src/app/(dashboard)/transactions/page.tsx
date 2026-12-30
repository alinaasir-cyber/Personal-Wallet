import { CategoryDomain } from "@prisma/client";
import { ActivePeriodBadge } from "@/components/finance/ActivePeriodBadge";
import { AddTransactionButton } from "@/components/finance/AddTransactionButton";
import { TransactionTable } from "@/components/finance/TransactionTable";
import { requireUser } from "@/lib/auth";
import { DateFilterParams } from "@/lib/date-range";
import { formatUsd } from "@/lib/format";
import { getActiveDateFilter } from "@/lib/period-cookie";
import { getFilteredTransactions, getUserCategoriesAndMeta } from "@/lib/queries";

const VALID_DOMAINS: CategoryDomain[] = [
  "INCOME",
  "GYM",
  "VACATION",
  "HEALTH",
  "DATE",
  "INVESTMENT",
  "CUSTOM",
];

interface TransactionsPageProps {
  searchParams: Promise<
    DateFilterParams & { categoryId?: string; q?: string; domain?: string }
  >;
}

export default async function TransactionsPage({
  searchParams,
}: TransactionsPageProps) {
  const user = await requireUser();
  const params = await searchParams;
  const filter = await getActiveDateFilter(params);
  const domain = VALID_DOMAINS.includes(params.domain as CategoryDomain)
    ? (params.domain as CategoryDomain)
    : undefined;

  const [{ categories, knownGyms }, transactions] = await Promise.all([
    getUserCategoriesAndMeta(user.id),
    getFilteredTransactions(user.id, filter, {
      domain,
      categoryId: params.categoryId || undefined,
      query: params.q || undefined,
    }),
  ]);

  const totalSum = transactions.reduce(
    (sum, t) => (t.kind === "INCOME" ? sum + t.amountUsd : sum - t.amountUsd),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">
              {domain === "INCOME" ? "Income Ledger" : "All Transactions"}
            </h1>
            <ActivePeriodBadge label={filter.label} />
          </div>
          <p className="text-sm text-[var(--muted)]">
            Search, filter, edit, or review your lifetime USD ledger.
          </p>
        </div>
        <AddTransactionButton
          categories={categories}
          defaultDomain={domain === "INCOME" ? "INCOME" : undefined}
          knownGyms={knownGyms}
          label={domain === "INCOME" ? "Add Income" : "Add Transaction"}
        />
      </div>

      <search className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <form method="GET" className="grid gap-3 sm:grid-cols-3">
          <input type="hidden" name="period" value={filter.period} />
          {domain ? <input type="hidden" name="domain" value={domain} /> : null}
          {filter.period === "year" ? (
            <input type="hidden" name="year" value={filter.year} />
          ) : null}
          {filter.period === "month" ? (
            <input type="hidden" name="month" value={filter.month} />
          ) : null}
          {filter.period === "custom" ? (
            <>
              <input type="hidden" name="from" value={filter.from} />
              <input type="hidden" name="to" value={filter.to} />
            </>
          ) : null}

          <div>
            <label htmlFor="tx-search" className="block text-xs font-medium text-[var(--muted)]">
              Search keyword
            </label>
            <input
              id="tx-search"
              name="q"
              type="search"
              defaultValue={params.q ?? ""}
              placeholder="Gym, restaurant, hospital, notes..."
              className="pf-input mt-1"
            />
          </div>

          <div>
            <label htmlFor="tx-cat-filter" className="block text-xs font-medium text-[var(--muted)]">
              Filter by category
            </label>
            <select
              id="tx-cat-filter"
              name="categoryId"
              defaultValue={params.categoryId ?? ""}
              className="pf-input mt-1"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="pf-btn-primary min-h-11 flex-1 rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Apply filters
            </button>
          </div>
        </form>
      </search>

      <div className="flex items-center justify-between text-sm text-[var(--muted)]">
        <span>Showing {transactions.length} transactions</span>
        <span className="font-mono font-semibold text-[var(--foreground)]">
          Net in view: {formatUsd(totalSum)}
        </span>
      </div>

      <TransactionTable
        rows={transactions}
        categories={categories}
        knownGyms={knownGyms}
        caption="Filtered transactions"
      />
    </div>
  );
}
