import Link from "next/link";
import { ActivePeriodBadge } from "@/components/finance/ActivePeriodBadge";
import { AddTransactionButton } from "@/components/finance/AddTransactionButton";
import { TransactionTable } from "@/components/finance/TransactionTable";
import { requireUser } from "@/lib/auth";
import { DateFilterParams } from "@/lib/date-range";
import { formatUsd } from "@/lib/format";
import { getActiveDateFilter } from "@/lib/period-cookie";
import { getFilteredTransactions, getUserCategoriesAndMeta } from "@/lib/queries";

export default async function GymPage({
  searchParams,
}: {
  searchParams: Promise<DateFilterParams & { sub?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const filter = await getActiveDateFilter(params);
  const subFilter = params.sub || "";

  const [{ categories, knownGyms }, allGymTx] = await Promise.all([
    getUserCategoriesAndMeta(user.id),
    getFilteredTransactions(user.id, filter, { domain: "GYM" }),
  ]);

  let membershipTotal = 0;
  let gearTotal = 0;
  let supplementTotal = 0;
  let vitaminTotal = 0;

  const byGymName = new Map<string, { total: number; count: number }>();
  const byItem = new Map<string, { type: string; total: number; count: number }>();

  for (const tx of allGymTx) {
    const subType = tx.gymSubType || "OTHER";
    if (subType === "MEMBERSHIP") {
      membershipTotal += tx.amountUsd;
      const gName = tx.gymName?.trim() || "Unspecified Gym";
      const cur = byGymName.get(gName) ?? { total: 0, count: 0 };
      cur.total += tx.amountUsd;
      cur.count += 1;
      byGymName.set(gName, cur);
    } else if (subType === "GEAR") {
      gearTotal += tx.amountUsd;
    } else if (subType === "SUPPLEMENT") {
      supplementTotal += tx.amountUsd;
    } else if (subType === "VITAMIN") {
      vitaminTotal += tx.amountUsd;
    }

    if (tx.itemName) {
      const key = `${subType}:${tx.itemName}`;
      const cur = byItem.get(key) ?? { type: subType, total: 0, count: 0 };
      cur.total += tx.amountUsd;
      cur.count += 1;
      byItem.set(key, cur);
    }
  }

  const visibleTx = subFilter
    ? allGymTx.filter((t) => (t.gymSubType || "OTHER") === subFilter)
    : allGymTx;

  const totalGym = allGymTx.reduce((s, t) => s + t.amountUsd, 0);
  const gymBreakdown = Array.from(byGymName.entries()).sort((a, b) => b[1].total - a[1].total);
  const itemBreakdown = Array.from(byItem.entries()).sort((a, b) => b[1].total - a[1].total);

  const tabs = [
    { id: "", label: "All Gym & Fitness" },
    { id: "MEMBERSHIP", label: "Memberships" },
    { id: "GEAR", label: "Gear & Apparel" },
    { id: "SUPPLEMENT", label: "Supplements" },
    { id: "VITAMIN", label: "Vitamins" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">Gym &amp; Fitness</h1>
            <ActivePeriodBadge label={filter.label} />
          </div>
          <p className="text-sm text-[var(--muted)]">
            Track memberships by gym (e.g., Somlifitness), apparel &amp; gear, supplements, and vitamins.
          </p>
        </div>
        <AddTransactionButton
          categories={categories}
          defaultDomain="GYM"
          knownGyms={knownGyms}
          label="Add Gym Expense"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = subFilter === tab.id;
          return (
            <Link
              key={tab.id || "all"}
              href={tab.id ? `/gym?sub=${tab.id}` : "/gym"}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="kpi-pastel-blue rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
          <p className="text-xs font-semibold uppercase text-emerald-800 dark:text-emerald-300">Total Fitness</p>
          <p className="mt-1 font-mono text-xl font-bold">{formatUsd(totalGym)}</p>
        </div>
        <div className="kpi-pastel-peach rounded-2xl border border-amber-200/70 p-4 dark:border-amber-800/40">
          <p className="text-xs font-semibold uppercase text-amber-800 dark:text-amber-300">Memberships</p>
          <p className="mt-1 font-mono text-xl font-bold">{formatUsd(membershipTotal)}</p>
        </div>
        <div className="kpi-pastel-cyan rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
          <p className="text-xs font-semibold uppercase text-emerald-800 dark:text-emerald-300">Gear &amp; Apparel</p>
          <p className="mt-1 font-mono text-xl font-bold">{formatUsd(gearTotal)}</p>
        </div>
        <div className="kpi-pastel-purple rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
          <p className="text-xs font-semibold uppercase text-emerald-800 dark:text-emerald-300">Supplements</p>
          <p className="mt-1 font-mono text-xl font-bold">{formatUsd(supplementTotal)}</p>
        </div>
        <div className="kpi-pastel-mint rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
          <p className="text-xs font-semibold uppercase text-emerald-800 dark:text-emerald-300">Vitamins</p>
          <p className="mt-1 font-mono text-xl font-bold">{formatUsd(vitaminTotal)}</p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="mb-3 text-base font-semibold">Spending by Gym</h2>
          {gymBreakdown.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No gym memberships logged yet. Add one with a gym name like Somlifitness.
            </p>
          ) : (
            <div className="space-y-2.5">
              {gymBreakdown.map(([name, info]) => (
                <div
                  key={name}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold">{name}</p>
                    <p className="text-xs text-[var(--muted)]">{info.count} payments</p>
                  </div>
                  <span className="font-mono font-bold">{formatUsd(info.total)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="mb-3 text-base font-semibold">
            Gear, Supplements &amp; Vitamins Breakdown
          </h2>
          {itemBreakdown.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              Log Whey Protein, Creatine, Vitamins, or Gym Gear to see item totals.
            </p>
          ) : (
            <div className="space-y-2.5">
              {itemBreakdown.map(([key, info]) => {
                const label = key.split(":")[1];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold">{label}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {info.type} · {info.count}x
                      </p>
                    </div>
                    <span className="font-mono font-bold">{formatUsd(info.total)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <TransactionTable
        rows={visibleTx}
        categories={categories}
        knownGyms={knownGyms}
        caption="Gym and fitness transactions"
        emptyMessage="No Gym & Fitness expenses recorded for this filter."
      />
    </div>
  );
}
