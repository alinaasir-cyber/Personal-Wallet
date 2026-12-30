import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin, Users } from "lucide-react";
import { AddTransactionButton } from "@/components/finance/AddTransactionButton";
import { TransactionTable } from "@/components/finance/TransactionTable";
import type { VacationTripOption } from "@/components/finance/TransactionModal";
import { VacationTripFormButton } from "@/components/finance/VacationTripFormButton";
import type { VacationTripFormData } from "@/components/finance/VacationTripFormButton";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { formatDateShort, formatUsd } from "@/lib/format";
import { getFilteredTransactions, getUserCategoriesAndMeta } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { resolveDateFilter } from "@/lib/date-range";

type TravelParty = "SOLO" | "TWO_PEOPLE" | "GROUP";
type TripStatus = "UPCOMING" | "ONGOING" | "COMPLETED";

function getTripStatus(startDate: string, endDate: string, today: string): TripStatus {
  if (today < startDate) return "UPCOMING";
  if (today > endDate) return "COMPLETED";
  return "ONGOING";
}

function partyLabel(party: TravelParty) {
  if (party === "TWO_PEOPLE") return "2 People";
  if (party === "GROUP") return "Group / Family";
  return "Solo";
}

function statusLabel(status: TripStatus) {
  if (status === "UPCOMING") return "Upcoming";
  if (status === "ONGOING") return "Ongoing";
  return "Completed";
}

export default async function VacationTripPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const user = await requireUser();
  const { tripId } = await params;
  const [{ categories, knownGyms }, rawTrip, rawTrips, allVacationExpenses] =
    await Promise.all([
      getUserCategoriesAndMeta(user.id),
      prisma.vacationTrip.findFirst({
        where: { id: tripId, userId: user.id },
      }),
      prisma.vacationTrip.findMany({
        where: { userId: user.id },
        orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
      }),
      getFilteredTransactions(
        user.id,
        resolveDateFilter({ period: "all" }),
        { domain: "VACATION" }
      ),
    ]);

  if (!rawTrip) notFound();

  const trip = {
    id: rawTrip.id,
    name: rawTrip.name,
    destination: rawTrip.destination,
    startDate: rawTrip.startDate.toISOString().slice(0, 10),
    endDate: rawTrip.endDate.toISOString().slice(0, 10),
    budgetUsd: rawTrip.budgetUsd === null ? null : Number(rawTrip.budgetUsd),
    travelParty: rawTrip.travelParty as TravelParty,
  };
  const today = new Date().toISOString().slice(0, 10);
  const status = getTripStatus(trip.startDate, trip.endDate, today);
  const expenses = allVacationExpenses.filter(
    (expense) => expense.vacationTripId === trip.id
  );
  const totalExpenses = expenses.reduce((total, expense) => total + expense.amountUsd, 0);
  const budgetLeft =
    trip.budgetUsd === null ? null : trip.budgetUsd - totalExpenses;
  const budgetProgress =
    trip.budgetUsd && trip.budgetUsd > 0
      ? Math.min((totalExpenses / trip.budgetUsd) * 100, 100)
      : 0;

  const vacationTrips: VacationTripOption[] = rawTrips.map((item) => ({
    id: item.id,
    name: item.name,
    destination: item.destination,
    travelParty: item.travelParty as TravelParty,
  }));
  const tripForm: VacationTripFormData = {
    ...trip,
    startDate: `${trip.startDate}T12:00:00.000Z`,
    endDate: `${trip.endDate}T12:00:00.000Z`,
  };
  return (
    <div className="space-y-5">
      <header className="pf-card pf-card-hover flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
        <div className="min-w-0">
          <Link
            href="/vacation"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Trips
          </Link>
          <h1 className="truncate font-bold tracking-tight">{trip.name}</h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-[var(--muted)]">
            <MapPin className="h-4 w-4 shrink-0" />
            {trip.destination}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <VacationTripFormButton trip={tripForm} label="Edit Trip" />
          <AddTransactionButton
            categories={categories}
            defaultDomain="VACATION"
            defaultVacationTripId={trip.id}
            knownGyms={knownGyms}
            vacationTrips={vacationTrips}
            label="Add Trip Expense"
          />
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="kpi-pastel-blue rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
          <div className="flex items-center gap-2 text-[var(--muted)]">
            <CalendarDays className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <p className="text-xs font-bold">Trip Status</p>
          </div>
          <p className="mt-3 text-xl font-bold">{statusLabel(status)}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {formatDateShort(`${trip.startDate}T12:00:00.000Z`)} –{" "}
            {formatDateShort(`${trip.endDate}T12:00:00.000Z`)}
          </p>
        </article>
        <article className="kpi-pastel-cyan rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
          <div className="flex items-center gap-2 text-[var(--muted)]">
            <Users className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
            <p className="text-xs font-bold">Travelers</p>
          </div>
          <p className="mt-3 text-xl font-bold">{partyLabel(trip.travelParty)}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {trip.travelParty === "GROUP" ? "3 or more people" : trip.travelParty === "SOLO" ? "1 person" : "2 people"}
          </p>
        </article>
        <article className="kpi-pastel-mint rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
          <p className="text-xs font-bold text-[var(--muted)]">Trip Expenses</p>
          <p className="mt-3 font-sans text-xl font-bold tabular-nums">{formatUsd(totalExpenses)}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {expenses.length} expense{expenses.length === 1 ? "" : "s"} recorded
          </p>
        </article>
        <article className="kpi-pastel-peach rounded-2xl border border-amber-200/70 p-4 dark:border-amber-800/40">
          <p className="text-xs font-bold text-[var(--muted)]">Trip Budget</p>
          <p className="mt-3 font-sans text-xl font-bold tabular-nums">
            {trip.budgetUsd === null ? "Not set" : formatUsd(trip.budgetUsd)}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {budgetLeft === null
              ? "Add a budget when editing this trip."
              : budgetLeft >= 0
                ? `${formatUsd(budgetLeft)} remaining`
                : `${formatUsd(Math.abs(budgetLeft))} over budget`}
          </p>
        </article>
      </section>

      {trip.budgetUsd !== null ? (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <h2>Budget Progress</h2>
            <span className="text-[var(--muted)]">
              {trip.budgetUsd > 0
                ? `${Math.round((totalExpenses / trip.budgetUsd) * 100)}% used`
                : "No budget set"}
            </span>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--surface-muted)]">
            <div
              className="h-full rounded-full bg-[var(--accent)]"
              style={{ width: `${budgetProgress}%` }}
            />
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <div>
          <h2>Trip Expenses</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Expenses linked to {trip.name}.
          </p>
        </div>
        <TransactionTable
          rows={expenses}
          categories={categories}
          knownGyms={knownGyms}
          vacationTrips={vacationTrips}
          caption={`${trip.name} expenses`}
          emptyMessage="No expenses have been added to this trip yet."
        />
      </section>
    </div>
  );
}
