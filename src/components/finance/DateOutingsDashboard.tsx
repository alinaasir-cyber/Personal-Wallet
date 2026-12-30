import Link from "next/link";
import {
  CalendarCheck,
  CalendarHeart,
  Camera,
  ChevronLeft,
  ChevronRight,
  MapPin,
  TrendingUp,
} from "lucide-react";
import { AddTransactionButton } from "@/components/finance/AddTransactionButton";
import { TransactionTable } from "@/components/finance/TransactionTable";
import { ActivePeriodBadge } from "@/components/finance/ActivePeriodBadge";
import type { CategoryOption } from "@/components/finance/TransactionModal";
import type { TransactionRow } from "@/components/finance/TransactionTable";
import { formatDateShort, formatUsd } from "@/lib/format";

export type DatePageView =
  | "all"
  | "upcoming"
  | "venues"
  | "completed"
  | "calendar"
  | "expenses"
  | "memories";

interface DateOutingsDashboardProps {
  view: DatePageView;
  filterLabel: string;
  monthParam?: string;
  categories: CategoryOption[];
  knownGyms: string[];
  outings: TransactionRow[];
}

function getMonthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function DateOutingsDashboard({
  view,
  filterLabel,
  monthParam,
  categories,
  knownGyms,
  outings,
}: DateOutingsDashboardProps) {
  const today = new Date().toISOString().slice(0, 10);
  const upcomingOutings = outings.filter(
    (outing) => outing.occurredAt.slice(0, 10) >= today
  );
  const completedOutings = outings.filter(
    (outing) => outing.occurredAt.slice(0, 10) < today
  );
  const memoryOutings = outings.filter((outing) => outing.datePhotoName);
  const visibleOutings =
    view === "upcoming"
      ? upcomingOutings
      : view === "completed"
        ? completedOutings
        : view === "memories"
          ? memoryOutings
          : outings;

  const totalSpent = outings.reduce((total, outing) => total + outing.amountUsd, 0);
  const spentByDate = new Map<string, number>();
  const spentByMonth = Array.from({ length: 12 }, (_, month) => ({
    month,
    label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" })
      .format(new Date(Date.UTC(new Date().getUTCFullYear(), month, 1))),
    total: 0,
  }));
  const chartYear = new Date().getUTCFullYear();

  for (const outing of outings) {
    const date = new Date(outing.occurredAt);
    const dateKey = date.toISOString().slice(0, 10);
    spentByDate.set(dateKey, (spentByDate.get(dateKey) ?? 0) + outing.amountUsd);
    if (date.getUTCFullYear() === chartYear) {
      spentByMonth[date.getUTCMonth()].total += outing.amountUsd;
    }
  }

  const venues = new Map<string, { total: number; count: number }>();
  for (const outing of outings) {
    const venue = outing.venueName?.trim() || "Unspecified Venue";
    const current = venues.get(venue) ?? { total: 0, count: 0 };
    current.total += outing.amountUsd;
    current.count += 1;
    venues.set(venue, current);
  }
  const venueList = Array.from(venues.entries()).sort(
    (left, right) => right[1].total - left[1].total
  );
  const topVenue = venueList[0] ?? null;
  const averagePerDate =
    spentByDate.size > 0 ? totalSpent / spentByDate.size : 0;
  const monthlyMax = Math.max(...spentByMonth.map((month) => month.total), 1);
  const highestMonth = [...spentByMonth].sort(
    (left, right) => right.total - left.total
  )[0];

  const requestedMonth = /^(\d{4})-(\d{2})$/.exec(monthParam ?? "");
  const requestedYear = requestedMonth ? Number(requestedMonth[1]) : NaN;
  const requestedMonthNumber = requestedMonth ? Number(requestedMonth[2]) : NaN;
  const calendarMonth =
    Number.isInteger(requestedYear) &&
    requestedYear >= 1900 &&
    requestedYear <= 2200 &&
    requestedMonthNumber >= 1 &&
    requestedMonthNumber <= 12
      ? new Date(Date.UTC(requestedYear, requestedMonthNumber - 1, 1))
      : new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const calendarYear = calendarMonth.getUTCFullYear();
  const calendarMonthIndex = calendarMonth.getUTCMonth();
  const daysInMonth = new Date(
    Date.UTC(calendarYear, calendarMonthIndex + 1, 0)
  ).getUTCDate();
  const leadingDays = calendarMonth.getUTCDay();
  const calendarCells = Array.from(
    { length: Math.ceil((leadingDays + daysInMonth) / 7) * 7 },
    (_, index) => {
      const day = index - leadingDays + 1;
      if (day < 1 || day > daysInMonth) {
        return { day: null, dateKey: `blank-${index}`, outings: [] };
      }
      const dateKey = `${calendarYear}-${String(calendarMonthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      return {
        day,
        dateKey,
        outings: outings.filter(
          (outing) => outing.occurredAt.slice(0, 10) === dateKey
        ),
      };
    }
  );
  const previousMonth = new Date(Date.UTC(calendarYear, calendarMonthIndex - 1, 1));
  const nextMonth = new Date(Date.UTC(calendarYear, calendarMonthIndex + 1, 1));
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(calendarMonth);

  const pageTitles: Record<DatePageView, string> = {
    all: "All Outings",
    upcoming: "Upcoming Outings",
    venues: "Venues & Places",
    completed: "Completed Outings",
    calendar: "Outing Calendar",
    expenses: "Outing Expenses",
    memories: "Photos & Memories",
  };

  const venueSection = (
    <section className="pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="mb-4 flex items-center gap-2">
        <MapPin className="h-5 w-5 text-rose-500" />
        <h2 className="pf-text-subtitle font-bold">Venues &amp; Places</h2>
      </div>
      {venueList.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {venueList.map(([venue, info], index) => (
            <article
              key={venue}
              className="pf-card-hover flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 px-3.5 py-3 text-sm"
            >
              <div className="min-w-0 pr-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500/12 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                    {index + 1}
                  </span>
                  <p className="truncate font-semibold">{venue}</p>
                </div>
                <p className="text-xs text-[var(--muted)]">{info.count} visits</p>
              </div>
              <span className="font-mono font-bold">{formatUsd(info.total)}</span>
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--muted)]">
          Venue totals will appear after you record an outing.
        </p>
      )}
    </section>
  );

  const transactionTable = (
    <TransactionTable
      rows={visibleOutings}
      categories={categories}
      knownGyms={knownGyms}
      titleHeading="Outing / Activity"
      dateHeading="Outing Date"
      amountHeading="Outing Expense"
      caption={pageTitles[view]}
      emptyMessage={
        view === "upcoming"
          ? "No upcoming outings recorded."
          : view === "completed"
            ? "No completed outings recorded."
            : "No outing expenses recorded for this period."
      }
    />
  );

  return (
    <div className="space-y-5">
      <header className="pf-card pf-card-hover flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="pf-text-page font-bold tracking-tight">
              {pageTitles[view]}
            </h1>
            <ActivePeriodBadge label={filterLabel} />
          </div>
          <p className="pf-text-body mt-0.5 text-[var(--muted)]">
            Plan outings, explore venues, track expenses, and keep your memories.
          </p>
        </div>
        <AddTransactionButton
          categories={categories}
          defaultDomain="DATE"
          knownGyms={knownGyms}
          label="Add Outing Expense"
        />
      </header>

      {view === "all" ? (
        <>
          <section
            aria-label="Outing summary"
            className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          >
            <div className="kpi-pastel-rose pf-card-hover rounded-2xl border border-rose-200/70 p-4 dark:border-rose-800/40">
              <p className="pf-text-caption font-semibold uppercase text-rose-800 dark:text-rose-300">
                All Outings
              </p>
              <p className="mt-1 font-mono text-xl font-bold">{outings.length}</p>
            </div>
            <div className="kpi-pastel-blue pf-card-hover rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
              <p className="pf-text-caption font-semibold uppercase text-emerald-800 dark:text-emerald-300">
                Upcoming Outings
              </p>
              <p className="mt-1 font-mono text-xl font-bold">
                {upcomingOutings.length}
              </p>
            </div>
            <div className="kpi-pastel-purple pf-card-hover rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
              <p className="pf-text-caption font-semibold uppercase text-emerald-800 dark:text-emerald-300">
                Completed Outings
              </p>
              <p className="mt-1 font-mono text-xl font-bold">
                {completedOutings.length}
              </p>
            </div>
            <div className="kpi-pastel-peach pf-card-hover rounded-2xl border border-amber-200/70 p-4 dark:border-amber-800/40">
              <p className="pf-text-caption font-semibold uppercase text-amber-800 dark:text-amber-300">
                Outing Expenses
              </p>
              <p className="mt-1 font-mono text-xl font-bold">
                {formatUsd(totalSpent)}
              </p>
            </div>
          </section>

          <section className="pf-card pf-card-hover grid gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <div className="flex items-center gap-2">
                <CalendarHeart className="h-5 w-5 text-rose-500" />
                <h2 className="pf-text-subtitle font-bold">Outing Summary</h2>
              </div>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm">
                <p>
                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Completed <strong className="ml-1">{completedOutings.length}</strong>
                </p>
                <p>
                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Upcoming <strong className="ml-1">{upcomingOutings.length}</strong>
                </p>
                <p className="text-[var(--muted)]">
                  Average per outing <strong className="ml-1 text-[var(--foreground)]">{formatUsd(averagePerDate)}</strong>
                </p>
                <p className="text-[var(--muted)]">
                  Top venue <strong className="ml-1 text-[var(--foreground)]">{topVenue?.[0] ?? "None yet"}</strong>
                </p>
              </div>
            </div>
            <div className="border-t border-[var(--border)] pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
              <p className="pf-text-caption font-semibold uppercase tracking-wider text-[var(--muted)]">
                Total Expenses
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {formatUsd(totalSpent)}
              </p>
            </div>
          </section>

          <section className="pf-card pf-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-rose-500" />
                  <h2 className="pf-text-subtitle font-bold">Monthly Outing Expenses</h2>
                </div>
                <p className="mt-0.5 pf-text-caption text-[var(--muted)]">
                  Outing expenses across {chartYear}
                </p>
              </div>
              <div className="text-right">
                <p className="pf-text-caption font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Highest Month
                </p>
                <p className="mt-1 font-mono text-sm font-bold">
                  {highestMonth.total > 0
                    ? `${highestMonth.label} · ${formatUsd(highestMonth.total)}`
                    : "No spending yet"}
                </p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-6 items-end gap-2 sm:grid-cols-12">
              {spentByMonth.map((month) => {
                const height =
                  month.total > 0
                    ? Math.max((month.total / monthlyMax) * 100, 8)
                    : 3;
                return (
                  <div
                    key={month.month}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <span className="max-w-full truncate font-mono text-[10px] text-[var(--muted)]">
                      {month.total > 0 ? formatUsd(month.total, true) : "$0"}
                    </span>
                    <div className="flex h-28 w-full items-end rounded-lg bg-[var(--surface-muted)]/60 p-1">
                      <div
                        className={`w-full rounded-md transition-all ${
                          month.total > 0
                            ? "bg-rose-400/85 hover:bg-rose-500"
                            : "bg-[var(--border)]"
                        }`}
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[var(--muted)]">
                      {month.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {venueSection}
          {transactionTable}
        </>
      ) : null}

      {view === "venues" ? venueSection : null}

      {view === "upcoming" || view === "completed" || view === "expenses" ? (
        <>
          <section className="pf-card pf-card-hover flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div>
              <p className="pf-text-caption font-semibold uppercase text-[var(--muted)]">
                {view === "upcoming"
                  ? "Scheduled Outings"
                  : view === "completed"
                    ? "Completed Outings"
                    : "Total Outing Expenses"}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {view === "upcoming"
                  ? upcomingOutings.length
                  : view === "completed"
                    ? completedOutings.length
                    : formatUsd(totalSpent)}
              </p>
            </div>
            <CalendarCheck className="h-8 w-8 text-rose-500" />
          </section>
          {transactionTable}
        </>
      ) : null}

      {view === "calendar" ? (
        <section className="pf-card pf-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/date?view=calendar&month=${getMonthKey(previousMonth)}`}
              aria-label="Previous month"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <h2 className="pf-text-subtitle font-bold">{monthLabel}</h2>
            <Link
              href={`/date?view=calendar&month=${getMonthKey(nextMonth)}`}
              aria-label="Next month"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-7 overflow-hidden rounded-xl border border-[var(--border)]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="border-b border-[var(--border)] bg-[var(--surface-muted)] px-1 py-2 text-center text-xs font-semibold text-[var(--muted)] sm:px-2"
              >
                {day}
              </div>
            ))}
            {calendarCells.map((cell) => (
              <div
                key={cell.dateKey}
                className={`min-h-20 border-b border-r border-[var(--border)] p-1.5 text-xs last:border-r-0 sm:min-h-24 sm:p-2 ${
                  cell.dateKey === today
                    ? "bg-rose-500/5"
                    : "bg-[var(--surface)]"
                }`}
              >
                {cell.day ? (
                  <>
                    <p
                      className={`font-semibold ${
                        cell.dateKey === today
                          ? "text-rose-600 dark:text-rose-300"
                          : "text-[var(--muted)]"
                      }`}
                    >
                      {cell.day}
                    </p>
                    {cell.outings.length > 0 ? (
                      <div className="mt-2 rounded-lg bg-rose-500/10 px-1.5 py-1 text-[10px] font-semibold text-rose-800 dark:text-rose-200 sm:text-xs">
                        <span className="block">
                          {cell.outings.length} outing
                          {cell.outings.length === 1 ? "" : "s"}
                        </span>
                        <span className="mt-0.5 block truncate font-mono font-medium">
                          {formatUsd(
                            cell.outings.reduce(
                              (total, outing) => total + outing.amountUsd,
                              0
                            ),
                            true
                          )}
                        </span>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            ))}
          </div>
          <p className="mt-3 pf-text-caption text-[var(--muted)]">
            Calendar totals include the current date-range filter.
          </p>
        </section>
      ) : null}

      {view === "memories" ? (
        memoryOutings.length > 0 ? (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {memoryOutings.map((outing) => (
              <article
                key={outing.id}
                className="pf-card pf-card-hover overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
              >
                <a
                  href={`/api/transactions/${outing.id}/date-photo`}
                  target="_blank"
                  rel="noreferrer"
                  className="block overflow-hidden bg-[var(--surface-muted)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/transactions/${outing.id}/date-photo`}
                    alt={`${outing.title} outing memory`}
                    className="h-52 w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </a>
                <div className="space-y-1.5 p-4">
                  <h2 className="font-bold">{outing.title}</h2>
                  <p className="text-sm text-[var(--muted)]">
                    {outing.venueName || "Venue not specified"} ·{" "}
                    {formatDateShort(outing.occurredAt)}
                  </p>
                  {outing.notes ? (
                    <p className="line-clamp-3 text-sm text-[var(--muted)]">
                      {outing.notes}
                    </p>
                  ) : null}
                  <p className="pt-1 font-mono text-sm font-semibold">
                    {formatUsd(outing.amountUsd)}
                  </p>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <section className="pf-card pf-card-hover rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center">
            <Camera className="mx-auto h-8 w-8 text-rose-500" />
            <h2 className="mt-3 font-semibold">No outing photos yet</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Add an outing expense and attach a photo to save a memory here.
            </p>
          </section>
        )
      ) : null}
    </div>
  );
}
