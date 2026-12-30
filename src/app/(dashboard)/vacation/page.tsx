import Link from "next/link";
import {
  CalendarDays,
  CircleDollarSign,
  MapPin,
  Plane,
  Users,
} from "lucide-react";
import { AddTransactionButton } from "@/components/finance/AddTransactionButton";
import { VacationTripFormButton } from "@/components/finance/VacationTripFormButton";
import type { VacationTripFormData } from "@/components/finance/VacationTripFormButton";
import { TransactionTable } from "@/components/finance/TransactionTable";
import type { VacationTripOption } from "@/components/finance/TransactionModal";
import { requireUser } from "@/lib/auth";
import { resolveDateFilter } from "@/lib/date-range";
import { formatDateShort, formatUsd } from "@/lib/format";
import { getFilteredTransactions, getUserCategoriesAndMeta } from "@/lib/queries";
import { prisma } from "@/lib/prisma";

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

export default async function VacationPage({
  searchParams,
}: {
  searchParams: Promise<{ party?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const partyFilter: TravelParty | null =
    params.party === "SOLO" ||
    params.party === "TWO_PEOPLE" ||
    params.party === "GROUP"
      ? params.party
      : null;

  const [{ categories, knownGyms }, rawTrips, allVacationExpenses] = await Promise.all([
    getUserCategoriesAndMeta(user.id),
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

  const today = new Date().toISOString().slice(0, 10);
  const trips = rawTrips.map((trip) => {
    const startDate = trip.startDate.toISOString().slice(0, 10);
    const endDate = trip.endDate.toISOString().slice(0, 10);
    const expenses = allVacationExpenses
      .filter((expense) => expense.vacationTripId === trip.id)
      .reduce((total, expense) => total + expense.amountUsd, 0);

    return {
      id: trip.id,
      name: trip.name,
      destination: trip.destination,
      startDate,
      endDate,
      budgetUsd: trip.budgetUsd === null ? null : Number(trip.budgetUsd),
      travelParty: trip.travelParty as TravelParty,
      status: getTripStatus(startDate, endDate, today),
      expenses,
    };
  });

  const vacationTrips: VacationTripOption[] = trips.map((trip) => ({
    id: trip.id,
    name: trip.name,
    destination: trip.destination,
    travelParty: trip.travelParty,
  }));
  const tripForms: VacationTripFormData[] = trips.map((trip) => ({
    id: trip.id,
    name: trip.name,
    destination: trip.destination,
    startDate: `${trip.startDate}T12:00:00.000Z`,
    endDate: `${trip.endDate}T12:00:00.000Z`,
    budgetUsd: trip.budgetUsd,
    travelParty: trip.travelParty,
  }));

  const visibleTrips = trips.filter(
    (trip) => !partyFilter || trip.travelParty === partyFilter
  );
  const visibleUnlinkedExpenses = allVacationExpenses.filter(
    (expense) =>
      !expense.vacationTripId &&
      (!partyFilter || (expense.travelParty ?? "SOLO") === partyFilter)
  );

  const upcomingCount = trips.filter((trip) => trip.status === "UPCOMING").length;
  const ongoingCount = trips.filter((trip) => trip.status === "ONGOING").length;
  const totalBudget = trips.reduce(
    (total, trip) => total + (trip.budgetUsd ?? 0),
    0
  );
  const totalExpenses = allVacationExpenses.reduce(
    (total, expense) => total + expense.amountUsd,
    0
  );
  const partyTitle = partyFilter ? `${partyLabel(partyFilter)} Trips` : "All Trips";

  return (
    <div className="space-y-5">
      <header className="pf-card pf-card-hover flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
        <div>
          <h1 className="font-bold tracking-tight">Vacation &amp; Travel</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <VacationTripFormButton label="Add Trip" />
          <AddTransactionButton
            categories={categories}
            defaultDomain="VACATION"
            knownGyms={knownGyms}
            vacationTrips={vacationTrips}
            label="Add Vacation Expense"
          />
        </div>
      </header>

      <section
        aria-label="Trip overview"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5"
      >
        {[
          {
            label: "All Trips",
            value: String(trips.length),
            note: "All planned trips",
            color: "blue",
            icon: Plane,
          },
          {
            label: "Upcoming Trips",
            value: String(upcomingCount),
            note: "Not started yet",
            color: "cyan",
            icon: CalendarDays,
          },
          {
            label: "Ongoing Trips",
            value: String(ongoingCount),
            note: "Currently in progress",
            color: "mint",
            icon: MapPin,
          },
          {
            label: "Total Trip Budget",
            value: formatUsd(totalBudget),
            note: "Across trips with a budget",
            color: "purple",
            icon: CircleDollarSign,
          },
          {
            label: "Trip Expenses",
            value: formatUsd(totalExpenses),
            note: "All Vacation expenses",
            color: "peach",
            icon: Users,
          },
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
              <p className="mt-2 truncate font-sans text-[22px] font-bold leading-tight tracking-tight tabular-nums">
                {card.value}
              </p>
              <p className="mt-1.5 truncate text-[10.5px] text-[var(--muted)]">
                {card.note}
              </p>
            </article>
          );
        })}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2>{partyTitle}</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {visibleTrips.length} trip{visibleTrips.length === 1 ? "" : "s"} ·{" "}
              {partyFilter ? `${partyLabel(partyFilter)} travelers` : "All traveler groups"}
            </p>
          </div>
        </div>

        {visibleTrips.length === 0 ? (
          <div className="pf-card-hover rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <Plane className="mx-auto h-8 w-8 text-[var(--accent)]" />
            <p className="mt-3 font-semibold">
              {partyFilter ? `No ${partyLabel(partyFilter).toLowerCase()} trips yet.` : "No trips planned yet."}
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Add a trip to record its destination, dates, travelers, and budget.
            </p>
            <div className="mt-4 flex justify-center">
              <VacationTripFormButton label="Plan Your First Trip" />
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleTrips.map((trip) => {
              const statusClass =
                trip.status === "UPCOMING"
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : trip.status === "ONGOING"
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "bg-[var(--surface-muted)] text-[var(--muted)]";
              const budgetProgress =
                trip.budgetUsd && trip.budgetUsd > 0
                  ? Math.min((trip.expenses / trip.budgetUsd) * 100, 100)
                  : 0;
              const formTrip = tripForms.find((form) => form.id === trip.id);

              return (
                <article
                  key={trip.id}
                  className="pf-card pf-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/vacation/${trip.id}`} className="min-w-0 flex-1">
                      <p className="truncate text-lg font-bold tracking-tight">{trip.name}</p>
                      <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-[var(--muted)]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        {trip.destination}
                      </p>
                    </Link>
                    {formTrip ? <VacationTripFormButton trip={formTrip} label="Edit" /> : null}
                  </div>

                  <div className="mt-4">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass}`}>
                      {statusLabel(trip.status)}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 text-sm">
                    <span className="text-[var(--muted)]">Travel dates</span>
                    <span className="text-right font-medium">
                      {formatDateShort(`${trip.startDate}T12:00:00.000Z`)} –{" "}
                      {formatDateShort(`${trip.endDate}T12:00:00.000Z`)}
                    </span>
                  </div>

                  <div className="mt-4 border-t border-[var(--border)] pt-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[var(--muted)]">Trip expenses</span>
                      <span className="font-semibold tabular-nums">{formatUsd(trip.expenses)}</span>
                    </div>
                    {trip.budgetUsd !== null ? (
                      <>
                        <div className="mt-2 flex items-center justify-between text-xs text-[var(--muted)]">
                          <span>Budget</span>
                          <span>{formatUsd(trip.budgetUsd)}</span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                          <div
                            className="h-full rounded-full bg-[var(--accent)]"
                            style={{ width: `${budgetProgress}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-right text-xs text-[var(--muted)]">
                          {trip.budgetUsd > 0
                            ? `${Math.round((trip.expenses / trip.budgetUsd) * 100)}% used`
                            : "No budget set"}
                        </p>
                      </>
                    ) : (
                      <p className="mt-2 text-xs text-[var(--muted)]">No budget set</p>
                    )}
                  </div>

                  <Link
                    href={`/vacation/${trip.id}`}
                    className="mt-4 inline-flex text-sm font-semibold text-[var(--accent)] hover:underline"
                  >
                    View trip details
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {visibleUnlinkedExpenses.length > 0 ? (
        <section className="space-y-3">
          <div>
            <h2>Expenses Not Linked to a Trip</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Older Vacation expenses remain here until you attach them to a planned trip.
            </p>
          </div>
          <TransactionTable
            rows={visibleUnlinkedExpenses}
            categories={categories}
            knownGyms={knownGyms}
            vacationTrips={vacationTrips}
            caption="Vacation expenses not linked to trips"
            emptyMessage="No unlinked Vacation expenses."
          />
        </section>
      ) : null}
    </div>
  );
}
