import Link from "next/link";
import { ActivePeriodBadge } from "@/components/finance/ActivePeriodBadge";
import { AddTransactionButton } from "@/components/finance/AddTransactionButton";
import { TransactionTable } from "@/components/finance/TransactionTable";
import { requireUser } from "@/lib/auth";
import { DateFilterParams } from "@/lib/date-range";
import { formatUsd } from "@/lib/format";
import { getActiveDateFilter } from "@/lib/period-cookie";
import { getFilteredTransactions, getUserCategoriesAndMeta } from "@/lib/queries";

export default async function HealthPage({
  searchParams,
}: {
  searchParams: Promise<DateFilterParams & { for?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const filter = await getActiveDateFilter(params);
  const forFilter = params.for || "";

  const [{ categories, knownGyms }, allHealthTx] = await Promise.all([
    getUserCategoriesAndMeta(user.id),
    getFilteredTransactions(user.id, filter, { domain: "HEALTH" }),
  ]);

  let selfTotal = 0;
  let othersTotal = 0;
  const byHospital = new Map<string, { facilityType: string; total: number; count: number }>();

  for (const tx of allHealthTx) {
    if (tx.healthFor === "OTHER") othersTotal += tx.amountUsd;
    else selfTotal += tx.amountUsd;

    const hospital = tx.venueName?.trim() || "Unspecified Facility";
    const cur = byHospital.get(hospital) ?? {
      facilityType: tx.facilityType || "HOSPITAL",
      total: 0,
      count: 0,
    };
    cur.total += tx.amountUsd;
    cur.count += 1;
    byHospital.set(hospital, cur);
  }

  const visibleTx = forFilter
    ? allHealthTx.filter((t) => (t.healthFor || "SELF") === forFilter)
    : allHealthTx;

  const totalHealth = allHealthTx.reduce((s, t) => s + t.amountUsd, 0);
  const hospitalList = Array.from(byHospital.entries()).sort((a, b) => b[1].total - a[1].total);

  const tabs = [
    {
      id: "",
      label: "All Medical",
      description: "All health records and medical expenses.",
    },
    {
      id: "SELF",
      label: "My Health (Self)",
      description: "Your personal health and medical records.",
    },
    {
      id: "OTHER",
      label: "Paid for Others",
      description: "Medical expenses you paid for other people.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">Health &amp; Medical</h1>
            <ActivePeriodBadge label={filter.label} />
          </div>
          <p className="text-sm text-[var(--muted)]">
            Separate personal medical bills from expenses you paid for others, and track hospitals visited.
          </p>
        </div>
        <AddTransactionButton
          categories={categories}
          defaultDomain="HEALTH"
          knownGyms={knownGyms}
          label="Add Health Expense"
        />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {tabs.map((tab) => {
          const active = forFilter === tab.id;
          return (
            <Link
              key={tab.id || "all"}
              href={tab.id ? `/health?for=${tab.id}` : "/health"}
              className={`pf-card-hover rounded-2xl border px-4 py-3 ${
                active
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]"
              }`}
            >
              <span className="block text-sm font-semibold">{tab.label}</span>
              <span className="mt-1 block text-xs text-[var(--muted)]">
                {tab.description}
              </span>
            </Link>
          );
        })}
      </div>

      <section className="mt-16 grid gap-4 sm:grid-cols-3">
        <div className="kpi-pastel-rose rounded-2xl border border-rose-200/70 p-4 dark:border-rose-800/40">
          <p className="text-xs font-semibold uppercase text-rose-800 dark:text-rose-300">Total Health</p>
          <p className="mt-1 font-mono text-xl font-bold">{formatUsd(totalHealth)}</p>
        </div>
        <div className="kpi-pastel-blue rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
          <p className="text-xs font-semibold uppercase text-emerald-800 dark:text-emerald-300">My Health (Self)</p>
          <p className="mt-1 font-mono text-xl font-bold">{formatUsd(selfTotal)}</p>
        </div>
        <div className="kpi-pastel-peach rounded-2xl border border-amber-200/70 p-4 dark:border-amber-800/40">
          <p className="text-xs font-semibold uppercase text-amber-800 dark:text-amber-300">Paid for Others</p>
          <p className="mt-1 font-mono text-xl font-bold">{formatUsd(othersTotal)}</p>
        </div>
      </section>

      {hospitalList.length > 0 ? (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="mb-3 text-base font-semibold">By Hospital / Clinic</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {hospitalList.map(([name, info]) => (
              <div
                key={name}
                className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-semibold">{name}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {info.facilityType} · {info.count} visits
                  </p>
                </div>
                <span className="font-mono font-bold">{formatUsd(info.total)}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <TransactionTable
        rows={visibleTx}
        categories={categories}
        knownGyms={knownGyms}
        titleHeading="Medical Description"
        dateHeading="Medical Date"
        amountHeading="Amount Paid"
        caption="Health and medical expenses"
        emptyMessage="No Health expenses recorded for this filter."
      />
    </div>
  );
}
