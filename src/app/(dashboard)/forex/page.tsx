import { ForexAnalyticsClient } from "@/components/forex/ForexAnalyticsClient";
import { ForexDashboardClient } from "@/components/forex/ForexDashboardClient";
import { requireUser } from "@/lib/auth";
import {
  getForexAccountsWithStats,
  getForexPayouts,
  getForexTradesAndConfig,
} from "@/lib/forex-queries";
import { prisma } from "@/lib/prisma";

export default async function ForexDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const { view } = await searchParams;
  const user = await requireUser();
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const sessionDateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(now);

  const [{ trades }, accounts, payouts, journalEntriesCount, routineDay] =
    await Promise.all([
      getForexTradesAndConfig(user.id),
      getForexAccountsWithStats(user.id),
      getForexPayouts(user.id),
      prisma.forexDailyEntry.count({ where: { userId: user.id } }),
      prisma.forexRoutineDay.findUnique({
        where: { userId_dateKey: { userId: user.id, dateKey: todayKey } },
        select: { maxLossUsd: true, maxTrades: true, onlyTakeRule: true },
      }),
    ]);

  const firstName = user.name.trim().split(/\s+/)[0] || user.name;

  if (view === "analytics") {
    return (
      <ForexAnalyticsClient
        sessionDateLabel={sessionDateLabel}
        accounts={accounts}
        trades={trades}
        payouts={payouts}
        journalEntriesCount={journalEntriesCount}
      />
    );
  }

  return (
    <ForexDashboardClient
      firstName={firstName}
      isAnalyticsView={false}
      sessionDateLabel={sessionDateLabel}
      todayKey={todayKey}
      accounts={accounts}
      trades={trades}
      payouts={payouts}
      journalEntriesCount={journalEntriesCount}
      riskPlan={{
        maxLossUsd: routineDay?.maxLossUsd ? Number(routineDay.maxLossUsd) : null,
        maxTrades: routineDay?.maxTrades ?? null,
        onlyTakeRule: routineDay?.onlyTakeRule ?? null,
      }}
    />
  );
}
