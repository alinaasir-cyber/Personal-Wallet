import {
  ForexRoutineClient,
  SerializedDailyEntry,
  SerializedGoal,
  SerializedRoutineDay,
  SerializedRoutineStep,
} from "@/components/forex/ForexRoutineClient";
import { requireUser } from "@/lib/auth";
import { seedForexDefaultsForUser } from "@/lib/forex-defaults";
import {
  getForexAccountsWithStats,
  getForexPayouts,
  getForexTradesAndConfig,
} from "@/lib/forex-queries";
import { prisma } from "@/lib/prisma";

export default async function ForexRoutinePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const user = await requireUser();
  await seedForexDefaultsForUser(user.id);
  const params = await searchParams;
  const view =
    params.view === "routines" ||
    params.view === "goals" ||
    params.view === "entries"
      ? params.view
      : "today";

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const sessionDateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(now);

  const [rawSteps, rawDays, rawGoals, rawEntries, accounts, { trades }, payouts] =
    await Promise.all([
      prisma.forexRoutineStep.findMany({
        where: { userId: user.id },
        orderBy: [{ period: "asc" }, { sortOrder: "asc" }],
      }),
      prisma.forexRoutineDay.findMany({
        where: { userId: user.id },
        orderBy: { dateKey: "desc" },
      }),
      prisma.forexGoal.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      }),
      prisma.forexDailyEntry.findMany({
        where: { userId: user.id },
        orderBy: [{ dateKey: "desc" }, { createdAt: "desc" }],
      }),
      getForexAccountsWithStats(user.id),
      getForexTradesAndConfig(user.id),
      getForexPayouts(user.id),
    ]);

  const steps: SerializedRoutineStep[] = rawSteps.map((s) => ({
    id: s.id,
    period: s.period,
    timeLabel: s.timeLabel,
    title: s.title,
    description: s.description,
    tag: s.tag,
    durationMin: s.durationMin,
  }));

  const routineDays: SerializedRoutineDay[] = rawDays.map((d) => ({
    dateKey: d.dateKey,
    completedStepIds: Array.isArray(d.completedStepIdsJson)
      ? d.completedStepIdsJson.filter((x): x is string => typeof x === "string")
      : [],
    energyRating: d.energyRating,
    focusRating: d.focusRating,
    calmRating: d.calmRating,
    disciplineRating: d.disciplineRating,
    maxLossUsd: d.maxLossUsd !== null ? Number(d.maxLossUsd) : null,
    maxTrades: d.maxTrades,
    onlyTakeRule: d.onlyTakeRule,
    focusTasks: Array.isArray(d.focusTasksJson)
      ? (d.focusTasksJson as unknown as SerializedRoutineDay["focusTasks"])
      : [],
    wentWell: d.wentWell,
    improve: d.improve,
    lesson: d.lesson,
  }));

  const goals: SerializedGoal[] = rawGoals.map((g) => ({
    id: g.id,
    title: g.title,
    category: g.category,
    measureBy: g.measureBy,
    targetValue: Number(g.targetValue),
    manualProgress: Number(g.manualProgress),
    startDate: g.startDate.toISOString(),
    deadline: g.deadline.toISOString(),
    routineScope: g.routineScope,
  }));

  const entries: SerializedDailyEntry[] = rawEntries.map((e) => ({
    id: e.id,
    dateKey: e.dateKey,
    title: e.title,
    gratitude: e.gratitude,
    battlePlan: Array.isArray(e.battlePlanJson)
      ? (e.battlePlanJson as unknown as SerializedDailyEntry["battlePlan"])
      : [],
    focusTasks: Array.isArray(e.focusTasksJson)
      ? (e.focusTasksJson as unknown as SerializedDailyEntry["focusTasks"])
      : [],
    mood: e.mood,
    affirmation: e.affirmation,
    tags: Array.isArray(e.tagsJson)
      ? e.tagsJson.filter((x): x is string => typeof x === "string")
      : [],
    notes: e.notes,
  }));

  return (
    <ForexRoutineClient
      initialView={view}
      todayKey={todayKey}
      sessionDateLabel={sessionDateLabel}
      steps={steps}
      routineDays={routineDays}
      goals={goals}
      entries={entries}
      accounts={accounts}
      trades={trades}
      payouts={payouts}
    />
  );
}
