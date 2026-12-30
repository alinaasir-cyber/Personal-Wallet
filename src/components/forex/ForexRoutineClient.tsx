"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  ArrowRight,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  CheckCheck,
  LayoutDashboard,
  ListChecks,
  Pencil,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Target,
  Trash2,
} from "lucide-react";
import {
  deleteDailyEntryAction,
  deleteForexGoalAction,
  deleteRoutineStepAction,
  incrementManualGoalAction,
  saveRoutineDayAction,
  upsertDailyEntryAction,
  upsertForexGoalAction,
  upsertRoutineStepAction,
} from "@/actions/forex/routine";
import { ModalDialog } from "@/components/ui/ModalDialog";
import {
  SerializedForexAccount,
  SerializedForexPayout,
  SerializedForexTrade,
} from "@/lib/forex-queries";
import { formatDateShort, formatUsd, toDateInputValue } from "@/lib/format";

export interface SerializedRoutineStep {
  id: string;
  period: "MORNING" | "EVENING";
  timeLabel: string;
  title: string;
  description: string;
  tag: string;
  durationMin: number;
}

export interface FocusTask {
  id: string;
  text: string;
  done: boolean;
}

export interface SerializedRoutineDay {
  dateKey: string;
  completedStepIds: string[];
  energyRating: number | null;
  focusRating: number | null;
  calmRating: number | null;
  disciplineRating: number | null;
  maxLossUsd: number | null;
  maxTrades: number | null;
  onlyTakeRule: string | null;
  focusTasks: FocusTask[];
  wentWell: string | null;
  improve: string | null;
  lesson: string | null;
}

export interface SerializedGoal {
  id: string;
  title: string;
  category: "PERFORMANCE" | "PROCESS" | "HABITS" | "PAYOUTS";
  measureBy:
    | "MANUAL"
    | "DAYS_JOURNALED"
    | "ROUTINE_DAYS"
    | "COMPLETED_STEP"
    | "NET_PNL"
    | "WIN_RATE"
    | "RECEIVED_PAYOUTS";
  targetValue: number;
  manualProgress: number;
  startDate: string;
  deadline: string;
  routineScope: string;
}

export interface BattlePlanRow {
  accountId?: string;
  accountName?: string;
  balanceDetail?: string;
  tradesTarget?: string;
  pipsTarget?: string;
  riskPct?: string;
  riskAmount?: string;
}

export interface SerializedDailyEntry {
  id: string;
  dateKey: string;
  title: string;
  gratitude: string | null;
  battlePlan: BattlePlanRow[];
  focusTasks: FocusTask[];
  mood: "HAPPY" | "SAD" | "ANNOYED" | "EXCITED" | "CALM";
  affirmation: string | null;
  tags: string[];
  notes: string | null;
}

interface ForexRoutineClientProps {
  initialView: "today" | "routines" | "goals" | "entries";
  todayKey: string;
  sessionDateLabel: string;
  steps: SerializedRoutineStep[];
  routineDays: SerializedRoutineDay[];
  goals: SerializedGoal[];
  entries: SerializedDailyEntry[];
  accounts: SerializedForexAccount[];
  trades: SerializedForexTrade[];
  payouts: SerializedForexPayout[];
}

const MOOD_OPTIONS = [
  { id: "HAPPY", label: "😊 HAPPY" },
  { id: "SAD", label: "😢 SAD" },
  { id: "ANNOYED", label: "😒 ANNOYED" },
  { id: "EXCITED", label: "🤩 EXCITED" },
  { id: "CALM", label: "😌 CALM" },
] as const;

const ENTRY_TAGS = [
  "Trading",
  "Personal",
  "Reflection",
  "Wins",
  "Lessons",
  "Strategy",
];

export function ForexRoutineClient({
  initialView,
  todayKey,
  sessionDateLabel,
  steps,
  routineDays,
  goals,
  entries,
  accounts,
  trades,
  payouts,
}: ForexRoutineClientProps) {
  const [activeTab, setActiveTab] = useState<
    "today" | "routines" | "goals" | "entries"
  >(initialView);
  const [routinePeriod, setRoutinePeriod] = useState<"MORNING" | "EVENING">(
    "MORNING"
  );
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const dayRecord = useMemo(
    () =>
      routineDays.find((d) => d.dateKey === selectedDateKey) ?? {
        dateKey: selectedDateKey,
        completedStepIds: [],
        energyRating: null,
        focusRating: null,
        calmRating: null,
        disciplineRating: null,
        maxLossUsd: null,
        maxTrades: null,
        onlyTakeRule: null,
        focusTasks: [],
        wentWell: null,
        improve: null,
        lesson: null,
      },
    [routineDays, selectedDateKey]
  );

  // Local optimistic state for selected day
  const [completedIds, setCompletedIds] = useState<string[]>(
    dayRecord.completedStepIds
  );
  const [focusTasks, setFocusTasks] = useState<FocusTask[]>(dayRecord.focusTasks);
  const [newFocusText, setNewFocusText] = useState("");
  const [energyRating, setEnergyRating] = useState<number | null>(
    dayRecord.energyRating
  );
  const [focusRating, setFocusRating] = useState<number | null>(
    dayRecord.focusRating
  );
  const [calmRating, setCalmRating] = useState<number | null>(dayRecord.calmRating);
  const [disciplineRating, setDisciplineRating] = useState<number | null>(
    dayRecord.disciplineRating
  );
  const [maxLossUsd, setMaxLossUsd] = useState(
    dayRecord.maxLossUsd !== null ? String(dayRecord.maxLossUsd) : ""
  );
  const [maxTrades, setMaxTrades] = useState(
    dayRecord.maxTrades !== null ? String(dayRecord.maxTrades) : ""
  );
  const [onlyTakeRule, setOnlyTakeRule] = useState(dayRecord.onlyTakeRule ?? "");
  const [wentWell, setWentWell] = useState(dayRecord.wentWell ?? "");
  const [improve, setImprove] = useState(dayRecord.improve ?? "");
  const [lesson, setLesson] = useState(dayRecord.lesson ?? "");

  // Step modal
  const [stepModalOpen, setStepModalOpen] = useState(false);
  const [editingStep, setEditingStep] = useState<SerializedRoutineStep | null>(null);
  const [stepTime, setStepTime] = useState("07:00");
  const [stepTitle, setStepTitle] = useState("");
  const [stepDesc, setStepDesc] = useState("");
  const [stepTag, setStepTag] = useState("PREPARATION");
  const [stepDuration, setStepDuration] = useState("10");

  // Goal modal & filter
  const [goalFilter, setGoalFilter] = useState<string>("ALL");
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState<
    "PERFORMANCE" | "PROCESS" | "HABITS" | "PAYOUTS"
  >("HABITS");
  const [goalMeasureBy, setGoalMeasureBy] = useState<SerializedGoal["measureBy"]>(
    "ROUTINE_DAYS"
  );
  const [goalTarget, setGoalTarget] = useState("20");
  const [goalStart, setGoalStart] = useState(todayKey);
  const [goalDeadline, setGoalDeadline] = useState(() =>
    toDateInputValue(new Date(new Date(`${todayKey}T12:00:00Z`).getTime() + 30 * 86400_000))
  );
  const [goalScope, setGoalScope] = useState<"MORNING" | "EVENING" | "BOTH">(
    "MORNING"
  );

  // Entry modal
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<SerializedDailyEntry | null>(
    null
  );
  const [entryTitle, setEntryTitle] = useState("");
  const [entryDateKey, setEntryDateKey] = useState(todayKey);
  const [entryGratitude, setEntryGratitude] = useState("");
  const [battlePlan, setBattlePlan] = useState<BattlePlanRow[]>([
    {
      accountId: "",
      accountName: "",
      balanceDetail: "",
      tradesTarget: "2-3",
      pipsTarget: "50",
      riskPct: "1%",
      riskAmount: "$50",
    },
  ]);
  const [entryTasks, setEntryTasks] = useState<FocusTask[]>([]);
  const [entryTaskDraft, setEntryTaskDraft] = useState("");
  const [entryMood, setEntryMood] = useState<SerializedDailyEntry["mood"]>("EXCITED");
  const [entryAffirmation, setEntryAffirmation] = useState("");
  const [entryTags, setEntryTags] = useState<string[]>(["Trading", "Personal"]);
  const [entryNotes, setEntryNotes] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const morningSteps = steps.filter((s) => s.period === "MORNING");
  const eveningSteps = steps.filter((s) => s.period === "EVENING");

  const morningDone = morningSteps.filter((s) =>
    completedIds.includes(s.id)
  ).length;
  const eveningDone = eveningSteps.filter((s) =>
    completedIds.includes(s.id)
  ).length;

  const routineStreak = useMemo(() => {
    const completedDays = new Set(
      routineDays
        .filter((d) => d.completedStepIds.length > 0)
        .map((d) => d.dateKey)
    );
    let streak = 0;
    const cursor = new Date(`${todayKey}T12:00:00Z`);
    for (let i = 0; i < 365; i++) {
      const key = cursor.toISOString().slice(0, 10);
      if (completedDays.has(key)) {
        streak += 1;
        cursor.setUTCDate(cursor.getUTCDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }, [routineDays, todayKey]);

  const toggleStep = (stepId: string) => {
    const next = completedIds.includes(stepId)
      ? completedIds.filter((id) => id !== stepId)
      : [...completedIds, stepId];
    setCompletedIds(next);
    startTransition(async () => {
      await saveRoutineDayAction({
        dateKey: selectedDateKey,
        completedStepIds: next,
      });
    });
  };

  const addDailyFocusTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFocusText.trim()) return;
    const next = [
      ...focusTasks,
      { id: crypto.randomUUID(), text: newFocusText.trim(), done: false },
    ];
    setFocusTasks(next);
    setNewFocusText("");
    startTransition(async () => {
      await saveRoutineDayAction({ dateKey: selectedDateKey, focusTasks: next });
    });
  };

  const toggleDailyFocusTask = (id: string) => {
    const next = focusTasks.map((t) =>
      t.id === id ? { ...t, done: !t.done } : t
    );
    setFocusTasks(next);
    startTransition(async () => {
      await saveRoutineDayAction({ dateKey: selectedDateKey, focusTasks: next });
    });
  };

  const deleteDailyFocusTask = (id: string) => {
    const next = focusTasks.filter((t) => t.id !== id);
    setFocusTasks(next);
    startTransition(async () => {
      await saveRoutineDayAction({ dateKey: selectedDateKey, focusTasks: next });
    });
  };

  const saveRiskPlan = () => {
    setError(null);
    startTransition(async () => {
      const res = await saveRoutineDayAction({
        dateKey: selectedDateKey,
        maxLossUsd: maxLossUsd ? Number(maxLossUsd) : null,
        maxTrades: maxTrades ? Number(maxTrades) : null,
        onlyTakeRule: onlyTakeRule || null,
      });
      if (!res.ok) setError(res.message);
      else setStatusMsg("Risk plan saved.");
    });
  };

  const saveReflection = () => {
    setError(null);
    startTransition(async () => {
      const res = await saveRoutineDayAction({
        dateKey: selectedDateKey,
        wentWell: wentWell || null,
        improve: improve || null,
        lesson: lesson || null,
      });
      if (!res.ok) setError(res.message);
      else setStatusMsg("Evening reflection saved.");
    });
  };

  const saveRating = (
    field: "energyRating" | "focusRating" | "calmRating" | "disciplineRating",
    val: number
  ) => {
    if (field === "energyRating") setEnergyRating(val);
    if (field === "focusRating") setFocusRating(val);
    if (field === "calmRating") setCalmRating(val);
    if (field === "disciplineRating") setDisciplineRating(val);

    startTransition(async () => {
      await saveRoutineDayAction({
        dateKey: selectedDateKey,
        [field]: val,
      });
    });
  };

  const openStepModal = (step: SerializedRoutineStep | null) => {
    setEditingStep(step);
    setStepTime(step?.timeLabel ?? (routinePeriod === "MORNING" ? "07:00" : "19:00"));
    setStepTitle(step?.title ?? "");
    setStepDesc(step?.description ?? "");
    setStepTag(step?.tag ?? "PREPARATION");
    setStepDuration(String(step?.durationMin ?? 10));
    setStepModalOpen(true);
  };

  const handleStepSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await upsertRoutineStepAction({
        id: editingStep?.id,
        period: routinePeriod,
        timeLabel: stepTime,
        title: stepTitle,
        description: stepDesc,
        tag: stepTag,
        durationMin: Number(stepDuration || 10),
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setStepModalOpen(false);
    });
  };

  const computeGoalProgress = (g: SerializedGoal) => {
    const liveTrades = trades.filter((t) => t.dataMode === "LIVE");
    switch (g.measureBy) {
      case "DAYS_JOURNALED":
        return entries.length;
      case "ROUTINE_DAYS":
        return routineDays.filter((d) => d.completedStepIds.length > 0).length;
      case "NET_PNL":
        return Math.max(0, liveTrades.reduce((s, t) => s + t.pnlUsd, 0));
      case "WIN_RATE": {
        const closed = liveTrades.filter((t) => t.status !== "ACTIVE");
        const wins = closed.filter((t) => t.status === "WIN").length;
        return closed.length > 0 ? Math.round((wins / closed.length) * 100) : 0;
      }
      case "RECEIVED_PAYOUTS":
        return payouts
          .filter((p) => p.status === "PAID")
          .reduce((s, p) => s + p.traderShare, 0);
      default:
        return g.manualProgress;
    }
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await upsertForexGoalAction({
        title: goalTitle,
        category: goalCategory,
        measureBy: goalMeasureBy,
        targetValue: Number(goalTarget),
        startDate: goalStart,
        deadline: goalDeadline,
        routineScope: goalScope,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setGoalTitle("");
      setGoalModalOpen(false);
      setStatusMsg("Goal created.");
    });
  };

  const openNewEntry = () => {
    setEditingEntry(null);
    setEntryTitle("");
    setEntryDateKey(selectedDateKey);
    setEntryGratitude("");
    setBattlePlan([
      {
        accountId: accounts[0]?.id ?? "",
        accountName: accounts[0]?.name ?? "",
        balanceDetail: accounts[0] ? formatUsd(accounts[0].currentEquityUsd) : "",
        tradesTarget: "2-3",
        pipsTarget: "50",
        riskPct: "1%",
        riskAmount: "$50",
      },
    ]);
    setEntryTasks([]);
    setEntryTaskDraft("");
    setEntryMood("EXCITED");
    setEntryAffirmation("");
    setEntryTags(["Trading", "Personal"]);
    setEntryNotes("");
    setEntryModalOpen(true);
  };

  const openEditEntry = (entry: SerializedDailyEntry) => {
    setEditingEntry(entry);
    setEntryTitle(entry.title);
    setEntryDateKey(entry.dateKey);
    setEntryGratitude(entry.gratitude ?? "");
    setBattlePlan(entry.battlePlan.length > 0 ? entry.battlePlan : []);
    setEntryTasks(entry.focusTasks);
    setEntryMood(entry.mood);
    setEntryAffirmation(entry.affirmation ?? "");
    setEntryTags(entry.tags);
    setEntryNotes(entry.notes ?? "");
    setEntryModalOpen(true);
  };

  const handleEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await upsertDailyEntryAction({
        id: editingEntry?.id,
        dateKey: entryDateKey,
        title: entryTitle,
        gratitude: entryGratitude || null,
        battlePlan,
        focusTasks: entryTasks,
        mood: entryMood,
        affirmation: entryAffirmation || null,
        tags: entryTags,
        notes: entryNotes || null,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setEntryModalOpen(false);
      setStatusMsg("Daily journal entry saved.");
    });
  };

  const todayEntry = entries.find((e) => e.dateKey === selectedDateKey);
  const selectedDayTrades = trades.filter(
    (t) => t.tradedAt.slice(0, 10) === selectedDateKey && t.dataMode === "LIVE"
  );
  const selectedDayPnl = selectedDayTrades.reduce((s, t) => s + t.pnlUsd, 0);

  const computedGoals = goals.map((g) => {
    const current = computeGoalProgress(g);
    const pct = Math.min(100, Math.round((current / Math.max(g.targetValue, 1)) * 100));
    return { ...g, current, pct };
  });

  const filteredGoals =
    goalFilter === "ALL"
      ? computedGoals
      : computedGoals.filter((g) => g.category === goalFilter);

  const completedGoalsCount = computedGoals.filter((g) => g.pct >= 100).length;
  const activeGoalsCount = computedGoals.length - completedGoalsCount;
  const avgGoalPct =
    computedGoals.length > 0
      ? Math.round(
          computedGoals.reduce((s, g) => s + g.pct, 0) / computedGoals.length
        )
      : 0;

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <header className="pf-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4">
        <div>
          <h1 className="pf-text-page font-bold tracking-tight">Daily Journal</h1>
          <p className="text-sm text-[var(--muted)]">
            Capture routines, daily tasks, goals, and the context of your day.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3.5 py-2">
          <CalendarIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              SESSION DATE
            </p>
            <p className="text-xs font-semibold">{sessionDateLabel}</p>
          </div>
        </div>
      </header>

      {/* Section Tabs */}
      <nav
        aria-label="Daily Journal sections"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="inline-flex flex-wrap items-center gap-1">
          {[
            { id: "today", label: "Today", icon: LayoutDashboard },
            { id: "routines", label: "Routines", icon: ListChecks },
            { id: "goals", label: "Goals", icon: Target },
            { id: "entries", label: "Entries", icon: BookOpen },
          ].map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() =>
                  setActiveTab(tab.id as "today" | "routines" | "goals" | "entries")
                }
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  active
                    ? "bg-[var(--surface-muted)] text-[var(--foreground)] shadow-sm"
                    : "text-[var(--muted)] hover:bg-[var(--surface-muted)]/60 hover:text-[var(--foreground)]"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="routine-date" className="font-medium text-[var(--muted)]">
            Date:
          </label>
          <input
            id="routine-date"
            type="date"
            value={selectedDateKey}
            onChange={(e) => setSelectedDateKey(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-medium"
          />
        </div>
      </nav>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      ) : null}

      {statusMsg ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300"
        >
          {statusMsg}
        </div>
      ) : null}

      {/* TAB 1: TODAY */}
      {activeTab === "today" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[var(--border)] pt-12">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                {formatDateShort(`${selectedDateKey}T12:00:00Z`)}
              </p>
              <h2 className="mt-1 text-3xl font-extrabold leading-9 tracking-tight">
                A clear mind. A purposeful day.
              </h2>
              <p className="mt-0.5 text-sm text-[var(--muted)]">
                Prepare with intention, focus on your process, and take time to reflect.
              </p>
            </div>
            <span className="rounded-lg bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)]">
              {routineStreak} day routine streak
            </span>
          </div>

          <div className="grid items-stretch gap-4 lg:grid-cols-3">
            {/* Morning Preview */}
            <section className="pf-card pf-card-hover flex h-full flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="font-bold">Morning routine</h3>
                </div>
                <span className="rounded-md bg-amber-100/90 px-2.5 py-1 font-sans text-[11px] font-bold text-amber-800">
                  {morningDone}/{morningSteps.length}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{
                    width: `${
                      morningSteps.length > 0
                        ? (morningDone / morningSteps.length) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <div className="flex-1 space-y-2">
                {morningSteps.slice(0, 3).map((s) => {
                  const checked = completedIds.includes(s.id);
                  return (
                    <label
                      key={s.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 px-3 py-3 text-xs transition-colors hover:border-amber-300 dark:hover:border-amber-700"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStep(s.id)}
                        className="accent-amber-500"
                      />
                      <span className={checked ? "line-through opacity-60" : "font-medium"}>
                        {s.title}
                      </span>
                    </label>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  setRoutinePeriod("MORNING");
                  setActiveTab("routines");
                }}
                className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] px-4 py-3 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(16,185,129,0.45)] transition hover:brightness-105"
              >
                Open routine <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </section>

            {/* Evening Preview */}
            <section className="pf-card pf-card-hover flex h-full flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Moon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="font-bold">Evening routine</h3>
                </div>
                <span className="rounded-md bg-emerald-100/90 px-2.5 py-1 font-sans text-[11px] font-bold text-emerald-800">
                  {eveningDone}/{eveningSteps.length}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{
                    width: `${
                      eveningSteps.length > 0
                        ? (eveningDone / eveningSteps.length) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <div className="flex-1 space-y-2">
                {eveningSteps.slice(0, 3).map((s) => {
                  const checked = completedIds.includes(s.id);
                  return (
                    <label
                      key={s.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 px-3 py-3 text-xs transition-colors hover:border-emerald-300 dark:hover:border-emerald-700"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStep(s.id)}
                        className="accent-emerald-500"
                      />
                      <span className={checked ? "line-through opacity-60" : "font-medium"}>
                        {s.title}
                      </span>
                    </label>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  setRoutinePeriod("EVENING");
                  setActiveTab("routines");
                }}
                className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs font-semibold transition-colors hover:bg-[var(--surface-muted)]"
              >
                Open routine <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </section>

            {/* Daily Journal Status */}
            <section className="pf-card pf-card-hover flex h-full flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="font-bold">Your daily journal</h3>
                </div>
                <span
                  className={`rounded-md px-2.5 py-1 text-[10px] font-bold uppercase ${
                    todayEntry
                      ? "bg-emerald-100/90 text-emerald-800"
                      : "bg-slate-200/75 text-slate-700"
                  }`}
                >
                  {todayEntry ? "LOGGED" : "NOT STARTED"}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--muted)]">
                Capture the context behind your trading. What did you notice, learn, and feel?
              </p>
              <p className="text-xs font-medium text-[var(--muted)]">
                {entries.length} journal days recorded
              </p>
              <button
                type="button"
                onClick={openNewEntry}
                className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] px-4 py-3 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(16,185,129,0.45)] transition hover:brightness-105"
              >
                {todayEntry ? "Log another entry" : "Write an entry"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
            {/* Daily Focus Tasks */}
            <section className="pf-card pf-card-hover flex min-h-[250px] flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <CheckCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-bold">Daily focus</h3>
                    <p className="text-[11px] text-[var(--muted)]">
                      Small actions for the day you selected.
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-[var(--surface-muted)] px-2.5 py-1 font-mono text-[11px] font-bold text-[var(--foreground)]">
                  {focusTasks.filter((t) => t.done).length}/{focusTasks.length} done
                </span>
              </div>
              <form onSubmit={addDailyFocusTask} className="flex gap-2">
                <input
                  type="text"
                  placeholder="What will you focus on?"
                  value={newFocusText}
                  onChange={(e) => setNewFocusText(e.target.value)}
                  className="pf-input min-w-0 flex-1"
                />
                <button
                  type="submit"
                  disabled={!newFocusText.trim()}
                  className="flex items-center gap-2 rounded-xl bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] px-4 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(16,185,129,0.45)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add
                </button>
              </form>
              {focusTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--border)] px-5 py-6 text-center">
                  <p className="text-xs leading-relaxed text-[var(--muted)]">
                    Give your day a clear focus.
                    <br />
                    Add a task to get started.
                  </p>
                </div>
              ) : (
                <ul className="flex-1 space-y-1.5">
                  {focusTasks.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2 text-xs"
                    >
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={() => toggleDailyFocusTask(t.id)}
                        />
                        <span className={t.done ? "line-through opacity-60" : ""}>
                          {t.text}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => deleteDailyFocusTask(t.id)}
                        aria-label="Remove task"
                        className="text-[var(--muted)] hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Goals in Focus */}
            <section className="pf-card pf-card-hover flex min-h-[250px] flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">Goals in focus</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab("goals")}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
                >
                  View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {computedGoals.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--border)] px-5 py-6 text-center">
                  <Target className="h-6 w-6 text-[var(--muted)]" aria-hidden="true" />
                  <p className="text-xs text-[var(--muted)]">
                    Turn your intentions into a measurable goal.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("goals")}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-[var(--surface-muted)]"
                  >
                    Explore goals
                  </button>
                </div>
              ) : (
                <div className="flex-1 space-y-2">
                  {computedGoals.slice(0, 3).map((g) => (
                    <div key={g.id} className="space-y-1 text-xs">
                      <div className="flex justify-between font-medium">
                        <span className="truncate">{g.title}</span>
                        <span className="font-mono">{g.pct}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${g.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : null}

      {/* TAB 2: ROUTINES */}
      {activeTab === "routines" ? (
        <div className="space-y-5">
          <div className="pf-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                CONSISTENCY BEFORE OUTCOMES
              </p>
              <h2 className="pf-text-section mt-1 font-bold">
                {routinePeriod === "MORNING"
                  ? "Prepare with intention."
                  : "Reflect. Reset. Return."}
              </h2>
              <p className="mt-0.5 text-sm text-[var(--muted)]">
                {routinePeriod === "MORNING"
                  ? "A clear mind, a defined plan, and a few deliberate steps before the session."
                  : "Review your decisions, capture a lesson, and leave the charts with a clear head."}
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1">
              <button
                type="button"
                onClick={() => setRoutinePeriod("MORNING")}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
                  routinePeriod === "MORNING"
                    ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                    : "text-[var(--muted)]"
                }`}
              >
                Morning
              </button>
              <button
                type="button"
                onClick={() => setRoutinePeriod("EVENING")}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
                  routinePeriod === "EVENING"
                    ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                    : "text-[var(--muted)]"
                }`}
              >
                Evening
              </button>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Routine Steps Checklist */}
            <section className="pf-card lg:col-span-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold">
                    {routinePeriod === "MORNING" ? "Morning routine" : "Evening routine"}
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    {routinePeriod === "MORNING" ? morningDone : eveningDone} of{" "}
                    {(routinePeriod === "MORNING" ? morningSteps : eveningSteps).length}{" "}
                    complete
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openStepModal(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New step
                </button>
              </div>

              <div className="space-y-2">
                {(routinePeriod === "MORNING" ? morningSteps : eveningSteps).map(
                  (step) => {
                    const checked = completedIds.includes(step.id);
                    return (
                      <div
                        key={step.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                          checked
                            ? "border-emerald-500/35 bg-emerald-500/8"
                            : "border-[var(--border)] bg-[var(--surface-muted)]/35"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleStep(step.id)}
                          className="flex flex-1 items-start gap-3 text-left"
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              checked
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : "border-[var(--border)] bg-[var(--surface)]"
                            }`}
                          >
                            {checked ? <Check className="h-3.5 w-3.5" /> : null}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs text-[var(--muted)]">
                                {step.timeLabel}
                              </span>
                              <span
                                className={`text-sm font-semibold ${
                                  checked ? "line-through opacity-60" : ""
                                }`}
                              >
                                {step.title}
                              </span>
                              <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--muted)]">
                                {step.tag}
                              </span>
                              <span className="text-[11px] text-[var(--muted)]">
                                {step.durationMin} min
                              </span>
                            </div>
                            {step.description ? (
                              <p className="mt-0.5 text-xs text-[var(--muted)]">
                                {step.description}
                              </p>
                            ) : null}
                          </div>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openStepModal(step)}
                            aria-label={`Edit ${step.title}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRoutineStepAction(step.id)}
                            aria-label={`Delete ${step.title}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--muted)] hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </section>

            {/* Right Sidebar of Routines */}
            <div className="space-y-4">
              {routinePeriod === "MORNING" ? (
                <>
                  <section className="pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm">Mindset check-in</h3>
                      <span className="text-[11px] text-[var(--muted)]">1 low · 5 high</span>
                    </div>
                    {[
                      { key: "energyRating" as const, label: "Energy", val: energyRating },
                      { key: "focusRating" as const, label: "Focus", val: focusRating },
                      { key: "calmRating" as const, label: "Calm", val: calmRating },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium">{item.label}</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => saveRating(item.key, n)}
                              className={`h-7 w-7 rounded-lg border text-xs font-bold ${
                                item.val === n
                                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                  : "border-[var(--border)] text-[var(--muted)]"
                              }`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </section>

                  <section className="pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                    <h3 className="font-bold text-sm">Your risk plan</h3>
                    <p className="text-[11px] text-[var(--muted)]">
                      PERSONAL LIMITS — syncs with Forex Dashboard alert banner
                    </p>
                    <div className="space-y-2">
                      <div>
                        <label htmlFor="rp-loss" className="block text-xs text-[var(--muted)]">
                          Maximum loss (USD)
                        </label>
                        <input
                          id="rp-loss"
                          type="number"
                          placeholder="e.g. 150"
                          value={maxLossUsd}
                          onChange={(e) => setMaxLossUsd(e.target.value)}
                          className="pf-input mt-1 font-mono"
                        />
                      </div>
                      <div>
                        <label htmlFor="rp-trades" className="block text-xs text-[var(--muted)]">
                          Maximum trades
                        </label>
                        <input
                          id="rp-trades"
                          type="number"
                          placeholder="e.g. 3"
                          value={maxTrades}
                          onChange={(e) => setMaxTrades(e.target.value)}
                          className="pf-input mt-1 font-mono"
                        />
                      </div>
                      <div>
                        <label htmlFor="rp-only" className="block text-xs text-[var(--muted)]">
                          Only take
                        </label>
                        <input
                          id="rp-only"
                          type="text"
                          placeholder="e.g. A+ setups in London/NY"
                          value={onlyTakeRule}
                          onChange={(e) => setOnlyTakeRule(e.target.value)}
                          className="pf-input mt-1"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={saveRiskPlan}
                      className="pf-btn-primary w-full rounded-xl py-2 text-xs font-semibold"
                    >
                      Save risk plan
                    </button>
                  </section>
                </>
              ) : (
                <>
                  <section className="pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                    <h3 className="font-bold text-sm">Discipline check-in</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">Discipline</span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => saveRating("disciplineRating", n)}
                            className={`h-7 w-7 rounded-lg border text-xs font-bold ${
                              disciplineRating === n
                                ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "border-[var(--border)] text-[var(--muted)]"
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  <section className="pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm">This day&apos;s trades</h3>
                      <Link
                        href="/forex/journal"
                        className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        Trading Journal
                      </Link>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center rounded-xl bg-[var(--surface-muted)]/60 p-3 text-xs">
                      <div>
                        <p className="text-[var(--muted)]">Net P&amp;L</p>
                        <p className="font-mono font-bold">{formatUsd(selectedDayPnl)}</p>
                      </div>
                      <div>
                        <p className="text-[var(--muted)]">Trades</p>
                        <p className="font-mono font-bold">{selectedDayTrades.length}</p>
                      </div>
                      <div>
                        <p className="text-[var(--muted)]">W / L</p>
                        <p className="font-mono font-bold">
                          {selectedDayTrades.filter((t) => t.status === "WIN").length} /{" "}
                          {selectedDayTrades.filter((t) => t.status === "LOSS").length}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                    <h3 className="font-bold text-sm">Close the day with clarity</h3>
                    <textarea
                      rows={2}
                      placeholder="What went well?"
                      value={wentWell}
                      onChange={(e) => setWentWell(e.target.value)}
                      className="pf-input"
                    />
                    <textarea
                      rows={2}
                      placeholder="What would you improve?"
                      value={improve}
                      onChange={(e) => setImprove(e.target.value)}
                      className="pf-input"
                    />
                    <textarea
                      rows={2}
                      placeholder="One lesson for tomorrow"
                      value={lesson}
                      onChange={(e) => setLesson(e.target.value)}
                      className="pf-input"
                    />
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={saveReflection}
                      className="pf-btn-primary w-full rounded-xl py-2 text-xs font-semibold"
                    >
                      Save reflection
                    </button>
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* TAB 3: GOALS */}
      {activeTab === "goals" ? (
        <div className="space-y-5">
          <div className="pf-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                SMALL STEPS. MEANINGFUL PROGRESS.
              </p>
              <h2 className="pf-text-section mt-1 font-bold">Give your process a direction.</h2>
              <p className="mt-0.5 text-sm text-[var(--muted)]">
                Set a target for your performance, preparation, or habits.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGoalModalOpen(true)}
              className="pf-btn-primary inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              New goal
            </button>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="kpi-pastel-blue rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
              <p className="text-xs font-semibold text-[var(--muted)]">Active goals</p>
              <p className="mt-1 font-mono text-2xl font-bold">{activeGoalsCount}</p>
            </div>
            <div className="kpi-pastel-mint rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
              <p className="text-xs font-semibold text-[var(--muted)]">Completed</p>
              <p className="mt-1 font-mono text-2xl font-bold">{completedGoalsCount}</p>
            </div>
            <div className="kpi-pastel-peach rounded-2xl border border-amber-200/70 p-4 dark:border-amber-800/40">
              <p className="text-xs font-semibold text-[var(--muted)]">Need attention</p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {computedGoals.filter((g) => g.pct < 30).length}
              </p>
            </div>
            <div className="kpi-pastel-purple rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
              <p className="text-xs font-semibold text-[var(--muted)]">Average progress</p>
              <p className="mt-1 font-mono text-2xl font-bold">{avgGoalPct}%</p>
            </div>
          </section>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "ALL", label: "All goals" },
              { id: "PERFORMANCE", label: "Performance" },
              { id: "PROCESS", label: "Process" },
              { id: "HABITS", label: "Habits" },
              { id: "PAYOUTS", label: "Payouts" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGoalFilter(t.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                  goalFilter === t.id
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {filteredGoals.length === 0 ? (
            <div className="pf-card rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3">
              <Target className="mx-auto h-8 w-8 text-[var(--muted)]" />
              <p className="text-sm font-bold">Your first goal starts here</p>
              <p className="text-xs text-[var(--muted)]">
                Choose one repeatable habit or a result you want to work toward.
              </p>
              <button
                type="button"
                onClick={() => setGoalModalOpen(true)}
                className="pf-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
              >
                + Create a goal
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredGoals.map((g) => (
                <div
                  key={g.id}
                  className="pf-card pf-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[var(--muted)]">
                        {g.category}
                      </span>
                      <h3 className="mt-1.5 font-bold">{g.title}</h3>
                      <p className="text-xs text-[var(--muted)]">
                        {formatDateShort(g.startDate)} → {formatDateShort(g.deadline)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteForexGoalAction(g.id)}
                      aria-label={`Delete ${g.title}`}
                      className="text-[var(--muted)] hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-mono">
                      <span>
                        {g.current} / {g.targetValue}
                      </span>
                      <span className="font-bold">{g.pct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all"
                        style={{ width: `${g.pct}%` }}
                      />
                    </div>
                  </div>

                  {g.measureBy === "MANUAL" ? (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => incrementManualGoalAction(g.id, g.current + 1)}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1 text-xs font-semibold"
                      >
                        +1 Progress
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 4: ENTRIES */}
      {activeTab === "entries" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="pf-text-section font-bold">Daily Journal Entries</h2>
            <button
              type="button"
              onClick={openNewEntry}
              className="pf-btn-primary inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              New entry
            </button>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="kpi-pastel-blue rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
              <p className="text-xs font-semibold text-[var(--muted)]">Total entries</p>
              <p className="mt-1 font-mono text-2xl font-bold">{entries.length}</p>
            </div>
            <div className="kpi-pastel-mint rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
              <p className="text-xs font-semibold text-[var(--muted)]">This week</p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {
                  entries.filter(
                    (e) =>
                      new Date(`${todayKey}T12:00:00Z`).getTime() -
                        new Date(`${e.dateKey}T12:00:00Z`).getTime() <=
                      7 * 86400_000
                  ).length
                }
              </p>
            </div>
            <div className="kpi-pastel-peach rounded-2xl border border-amber-200/70 p-4 dark:border-amber-800/40">
              <p className="text-xs font-semibold text-[var(--muted)]">Routine Streak</p>
              <p className="mt-1 font-mono text-2xl font-bold">{routineStreak}d</p>
            </div>
            <div className="kpi-pastel-purple rounded-2xl border border-emerald-200/70 p-4 dark:border-emerald-800/40">
              <p className="text-xs font-semibold text-[var(--muted)]">Today mood</p>
              <p className="mt-1 text-lg font-bold">
                {todayEntry
                  ? MOOD_OPTIONS.find((m) => m.id === todayEntry.mood)?.label
                  : "—"}
              </p>
            </div>
          </section>

          {entries.length === 0 ? (
            <div className="pf-card rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-2">
              <Sparkles className="mx-auto h-8 w-8 text-[var(--muted)]" />
              <p className="text-sm font-bold">No days yet</p>
              <p className="text-xs text-[var(--muted)]">
                Start logging your trading journal days to track your progress.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {entries.map((entry) => (
                <article
                  key={entry.id}
                  className="pf-card pf-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[var(--muted)]">
                        {formatDateShort(`${entry.dateKey}T12:00:00Z`)} ·{" "}
                        {MOOD_OPTIONS.find((m) => m.id === entry.mood)?.label}
                      </p>
                      <h3 className="mt-0.5 text-base font-bold">{entry.title}</h3>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEditEntry(entry)}
                        aria-label={`Edit ${entry.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDailyEntryAction(entry.id)}
                        aria-label={`Delete ${entry.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {entry.affirmation ? (
                    <p className="rounded-xl bg-emerald-500/8 px-3 py-2 text-xs italic text-[var(--foreground)]">
                      &ldquo;{entry.affirmation}&rdquo;
                    </p>
                  ) : null}

                  {entry.gratitude ? (
                    <p className="text-xs text-[var(--muted)]">
                      <strong>Gratitude:</strong> {entry.gratitude}
                    </p>
                  ) : null}

                  {entry.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {entry.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[11px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Modal: Routine Step */}
      <ModalDialog
        open={stepModalOpen}
        onClose={() => setStepModalOpen(false)}
        title={editingStep ? "Edit Routine Step" : "Add Routine Step"}
      >
        <form onSubmit={handleStepSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="st-time" className="block text-xs font-medium text-[var(--muted)]">
                Time
              </label>
              <input
                id="st-time"
                type="text"
                value={stepTime}
                onChange={(e) => setStepTime(e.target.value)}
                className="pf-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="st-dur" className="block text-xs font-medium text-[var(--muted)]">
                Duration (min)
              </label>
              <input
                id="st-dur"
                type="number"
                min="1"
                value={stepDuration}
                onChange={(e) => setStepDuration(e.target.value)}
                className="pf-input mt-1 font-mono"
              />
            </div>
          </div>
          <div>
            <label htmlFor="st-title" className="block text-xs font-medium text-[var(--muted)]">
              Step Title *
            </label>
            <input
              id="st-title"
              type="text"
              required
              value={stepTitle}
              onChange={(e) => setStepTitle(e.target.value)}
              className="pf-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="st-desc" className="block text-xs font-medium text-[var(--muted)]">
              Description
            </label>
            <input
              id="st-desc"
              type="text"
              value={stepDesc}
              onChange={(e) => setStepDesc(e.target.value)}
              className="pf-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="st-tag" className="block text-xs font-medium text-[var(--muted)]">
              Tag
            </label>
            <select
              id="st-tag"
              value={stepTag}
              onChange={(e) => setStepTag(e.target.value)}
              className="pf-input mt-1"
            >
              {["BODY", "MINDSET", "PREPARATION", "RISK", "REVIEW", "JOURNAL", "WIND DOWN"].map(
                (t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                )
              )}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStepModalOpen(false)}
              className="min-h-10 rounded-xl border border-[var(--border)] px-4 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="pf-btn-primary min-h-10 rounded-xl px-5 text-sm font-semibold"
            >
              Save step
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Create Goal */}
      <ModalDialog
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="Create a goal"
        subtitle="Choose a meaningful target. Link it to your routine, journal, or trading results."
      >
        <form onSubmit={handleGoalSubmit} className="space-y-4">
          <div>
            <label htmlFor="g-title" className="block text-xs font-medium text-[var(--muted)]">
              Goal title *
            </label>
            <input
              id="g-title"
              type="text"
              required
              placeholder="e.g., Complete 20 morning routines this month"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              className="pf-input mt-1"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="g-cat" className="block text-xs font-medium text-[var(--muted)]">
                Category
              </label>
              <select
                id="g-cat"
                value={goalCategory}
                onChange={(e) =>
                  setGoalCategory(
                    e.target.value as "PERFORMANCE" | "PROCESS" | "HABITS" | "PAYOUTS"
                  )
                }
                className="pf-input mt-1"
              >
                <option value="HABITS">Habits</option>
                <option value="PROCESS">Process</option>
                <option value="PERFORMANCE">Performance</option>
                <option value="PAYOUTS">Payouts</option>
              </select>
            </div>
            <div>
              <label htmlFor="g-measure" className="block text-xs font-medium text-[var(--muted)]">
                Measure progress by
              </label>
              <select
                id="g-measure"
                value={goalMeasureBy}
                onChange={(e) =>
                  setGoalMeasureBy(e.target.value as SerializedGoal["measureBy"])
                }
                className="pf-input mt-1"
              >
                <option value="ROUTINE_DAYS">Routine days</option>
                <option value="DAYS_JOURNALED">Days journaled</option>
                <option value="NET_PNL">Net trading P&amp;L ($)</option>
                <option value="WIN_RATE">Win rate (%)</option>
                <option value="RECEIVED_PAYOUTS">Received payouts ($)</option>
                <option value="MANUAL">Manual progress</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="g-target" className="block text-xs font-medium text-[var(--muted)]">
                Target *
              </label>
              <input
                id="g-target"
                type="number"
                min="1"
                required
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="pf-input mt-1 font-mono"
              />
            </div>
            <div>
              <label htmlFor="g-start" className="block text-xs font-medium text-[var(--muted)]">
                Start date
              </label>
              <input
                id="g-start"
                type="date"
                value={goalStart}
                onChange={(e) => setGoalStart(e.target.value)}
                className="pf-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="g-end" className="block text-xs font-medium text-[var(--muted)]">
                Deadline
              </label>
              <input
                id="g-end"
                type="date"
                value={goalDeadline}
                onChange={(e) => setGoalDeadline(e.target.value)}
                className="pf-input mt-1"
              />
            </div>
          </div>
          <div>
            <label htmlFor="g-scope" className="block text-xs font-medium text-[var(--muted)]">
              Routine
            </label>
            <select
              id="g-scope"
              value={goalScope}
              onChange={(e) =>
                setGoalScope(e.target.value as "MORNING" | "EVENING" | "BOTH")
              }
              className="pf-input mt-1"
            >
              <option value="MORNING">Morning</option>
              <option value="EVENING">Evening</option>
              <option value="BOTH">Morning and evening</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="min-h-10 rounded-xl border border-[var(--border)] px-4 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="pf-btn-primary min-h-10 rounded-xl px-5 text-sm font-semibold"
            >
              Create goal
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: New Daily Journal Entry */}
      <ModalDialog
        open={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        title={editingEntry ? "Edit Day" : "New Day"}
        subtitle="Log your daily trading journey, battle plan, mood, and affirmation."
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleEntrySubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="en-title" className="block text-xs font-bold uppercase text-[var(--muted)]">
                Title *
              </label>
              <input
                id="en-title"
                type="text"
                required
                placeholder="Day title..."
                value={entryTitle}
                onChange={(e) => setEntryTitle(e.target.value)}
                className="pf-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="en-date" className="block text-xs font-bold uppercase text-[var(--muted)]">
                Date *
              </label>
              <input
                id="en-date"
                type="date"
                required
                value={entryDateKey}
                onChange={(e) => setEntryDateKey(e.target.value)}
                className="pf-input mt-1"
              />
            </div>
          </div>

          <div>
            <label htmlFor="en-gratitude" className="block text-xs font-bold uppercase text-[var(--muted)]">
              Gratitude
            </label>
            <textarea
              id="en-gratitude"
              rows={2}
              placeholder="What fills your heart with gratitude today..."
              value={entryGratitude}
              onChange={(e) => setEntryGratitude(e.target.value)}
              className="pf-input mt-1"
            />
          </div>

          {/* Daily Battle Plan */}
          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[var(--muted)]">
                Daily Battle Plan
              </span>
              <button
                type="button"
                onClick={() =>
                  setBattlePlan((prev) => [
                    ...prev,
                    {
                      accountId: "",
                      accountName: "",
                      balanceDetail: "",
                      tradesTarget: "2-3",
                      pipsTarget: "50",
                      riskPct: "1%",
                      riskAmount: "$50",
                    },
                  ])
                }
                className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                + Add Account
              </button>
            </div>
            {battlePlan.map((row, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-5">
                <select
                  value={row.accountId ?? ""}
                  onChange={(e) => {
                    const acc = accounts.find((a) => a.id === e.target.value);
                    setBattlePlan((prev) =>
                      prev.map((r, i) =>
                        i === idx
                          ? {
                              ...r,
                              accountId: acc?.id ?? "",
                              accountName: acc?.name ?? "",
                              balanceDetail: acc
                                ? formatUsd(acc.currentEquityUsd)
                                : r.balanceDetail,
                            }
                          : r
                      )
                    );
                  }}
                  className="pf-input sm:col-span-2"
                >
                  <option value="">Select account</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Trades (2-3)"
                  value={row.tradesTarget ?? ""}
                  onChange={(e) =>
                    setBattlePlan((prev) =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, tradesTarget: e.target.value } : r
                      )
                    )
                  }
                  className="pf-input"
                />
                <input
                  type="text"
                  placeholder="Pips (50)"
                  value={row.pipsTarget ?? ""}
                  onChange={(e) =>
                    setBattlePlan((prev) =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, pipsTarget: e.target.value } : r
                      )
                    )
                  }
                  className="pf-input"
                />
                <input
                  type="text"
                  placeholder="Risk ($50)"
                  value={row.riskAmount ?? ""}
                  onChange={(e) =>
                    setBattlePlan((prev) =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, riskAmount: e.target.value } : r
                      )
                    )
                  }
                  className="pf-input"
                />
              </div>
            ))}
          </div>

          {/* Focus Tasks */}
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase text-[var(--muted)]">
              Focus Tasks
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add a focus task..."
                value={entryTaskDraft}
                onChange={(e) => setEntryTaskDraft(e.target.value)}
                className="pf-input"
              />
              <button
                type="button"
                onClick={() => {
                  if (!entryTaskDraft.trim()) return;
                  setEntryTasks((prev) => [
                    ...prev,
                    {
                      id: crypto.randomUUID(),
                      text: entryTaskDraft.trim(),
                      done: false,
                    },
                  ]);
                  setEntryTaskDraft("");
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 text-xs font-semibold"
              >
                Add
              </button>
            </div>
            {entryTasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs"
              >
                <span>{t.text}</span>
                <button
                  type="button"
                  onClick={() =>
                    setEntryTasks((prev) => prev.filter((x) => x.id !== t.id))
                  }
                  className="text-[var(--muted)] hover:text-rose-600"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          {/* Mood */}
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase text-[var(--muted)]">
              How are you feeling?
            </span>
            <div className="flex flex-wrap gap-2">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setEntryMood(m.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    entryMood === m.id
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--muted)]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="en-aff" className="block text-xs font-bold uppercase text-[var(--muted)]">
              Today&apos;s Affirmation
            </label>
            <textarea
              id="en-aff"
              rows={2}
              placeholder="I am disciplined, patient, and profitable..."
              value={entryAffirmation}
              onChange={(e) => setEntryAffirmation(e.target.value)}
              className="pf-input mt-1"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase text-[var(--muted)]">
              Tags
            </span>
            <div className="flex flex-wrap gap-2">
              {ENTRY_TAGS.map((tag) => {
                const active = entryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setEntryTags((prev) =>
                        prev.includes(tag)
                          ? prev.filter((t) => t !== tag)
                          : [...prev, tag]
                      )
                    }
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      active
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--muted)]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="en-notes" className="block text-xs font-bold uppercase text-[var(--muted)]">
              Additional Notes
            </label>
            <textarea
              id="en-notes"
              rows={2}
              placeholder="Any additional thoughts, observations, or market insights..."
              value={entryNotes}
              onChange={(e) => setEntryNotes(e.target.value)}
              className="pf-input mt-1"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEntryModalOpen(false)}
              className="min-h-10 rounded-xl border border-[var(--border)] px-4 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="pf-btn-primary min-h-10 rounded-xl px-5 text-sm font-semibold"
            >
              Save Day
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
