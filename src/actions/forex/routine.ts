"use server";

import { revalidatePath } from "next/cache";
import { ActionResult, AppActionError, handleActionError, ok } from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { seedForexDefaultsForUser } from "@/lib/forex-defaults";
import {
  forexDailyEntrySchema,
  forexGoalSchema,
  forexRoutineDaySchema,
  forexRoutineStepSchema,
} from "@/lib/forex-validations";
import { prisma } from "@/lib/prisma";

function revalidateRoutineViews() {
  revalidatePath("/forex");
  revalidatePath("/forex/routine");
}

export async function upsertRoutineStepAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    await seedForexDefaultsForUser(user.id);
    const parsed = forexRoutineStepSchema.parse(input);

    if (parsed.id) {
      const existing = await prisma.forexRoutineStep.findFirst({
        where: { id: parsed.id, userId: user.id },
        select: { id: true },
      });
      if (!existing) {
        throw new AppActionError("Routine step not found.", "NOT_FOUND");
      }
      const updated = await prisma.forexRoutineStep.update({
        where: { id: existing.id },
        data: {
          period: parsed.period,
          timeLabel: parsed.timeLabel,
          title: parsed.title,
          description: parsed.description,
          tag: parsed.tag,
          durationMin: parsed.durationMin,
        },
        select: { id: true },
      });
      revalidateRoutineViews();
      return ok({ id: updated.id }, "Routine step updated.");
    }

    const last = await prisma.forexRoutineStep.findFirst({
      where: { userId: user.id, period: parsed.period },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });

    const created = await prisma.forexRoutineStep.create({
      data: {
        userId: user.id,
        period: parsed.period,
        timeLabel: parsed.timeLabel,
        title: parsed.title,
        description: parsed.description,
        tag: parsed.tag,
        durationMin: parsed.durationMin,
        sortOrder: (last?.sortOrder ?? 0) + 1,
      },
      select: { id: true },
    });

    revalidateRoutineViews();
    return ok({ id: created.id }, "Routine step added.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteRoutineStepAction(
  stepId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexRoutineStep.findFirst({
      where: { id: stepId, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppActionError("Routine step not found.", "NOT_FOUND");
    }

    await prisma.forexRoutineStep.delete({ where: { id: existing.id } });
    revalidateRoutineViews();
    return ok(undefined, "Step removed.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function saveRoutineDayAction(
  input: unknown
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const parsed = forexRoutineDaySchema.parse(input);

    const existing = await prisma.forexRoutineDay.findUnique({
      where: {
        userId_dateKey: { userId: user.id, dateKey: parsed.dateKey },
      },
    });

    if (!existing) {
      await prisma.forexRoutineDay.create({
        data: {
          userId: user.id,
          dateKey: parsed.dateKey,
          completedStepIdsJson: parsed.completedStepIds ?? [],
          energyRating: parsed.energyRating ?? null,
          focusRating: parsed.focusRating ?? null,
          calmRating: parsed.calmRating ?? null,
          disciplineRating: parsed.disciplineRating ?? null,
          maxLossUsd: parsed.maxLossUsd ?? null,
          maxTrades: parsed.maxTrades ?? null,
          onlyTakeRule: parsed.onlyTakeRule ?? null,
          focusTasksJson: parsed.focusTasks ?? [],
          wentWell: parsed.wentWell ?? null,
          improve: parsed.improve ?? null,
          lesson: parsed.lesson ?? null,
        },
      });
    } else {
      await prisma.forexRoutineDay.update({
        where: { id: existing.id },
        data: {
          ...(parsed.completedStepIds !== undefined
            ? { completedStepIdsJson: parsed.completedStepIds }
            : {}),
          ...(parsed.energyRating !== undefined
            ? { energyRating: parsed.energyRating }
            : {}),
          ...(parsed.focusRating !== undefined
            ? { focusRating: parsed.focusRating }
            : {}),
          ...(parsed.calmRating !== undefined
            ? { calmRating: parsed.calmRating }
            : {}),
          ...(parsed.disciplineRating !== undefined
            ? { disciplineRating: parsed.disciplineRating }
            : {}),
          ...(parsed.maxLossUsd !== undefined
            ? { maxLossUsd: parsed.maxLossUsd }
            : {}),
          ...(parsed.maxTrades !== undefined
            ? { maxTrades: parsed.maxTrades }
            : {}),
          ...(parsed.onlyTakeRule !== undefined
            ? { onlyTakeRule: parsed.onlyTakeRule }
            : {}),
          ...(parsed.focusTasks !== undefined
            ? { focusTasksJson: parsed.focusTasks }
            : {}),
          ...(parsed.wentWell !== undefined ? { wentWell: parsed.wentWell } : {}),
          ...(parsed.improve !== undefined ? { improve: parsed.improve } : {}),
          ...(parsed.lesson !== undefined ? { lesson: parsed.lesson } : {}),
        },
      });
    }

    revalidateRoutineViews();
    return ok(undefined, "Saved.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function upsertForexGoalAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = forexGoalSchema.parse(input);
    const startDate = new Date(`${parsed.startDate.slice(0, 10)}T12:00:00.000Z`);
    const deadline = new Date(`${parsed.deadline.slice(0, 10)}T12:00:00.000Z`);

    if (parsed.id) {
      const existing = await prisma.forexGoal.findFirst({
        where: { id: parsed.id, userId: user.id },
        select: { id: true },
      });
      if (!existing) {
        throw new AppActionError("Goal not found.", "NOT_FOUND");
      }
      const updated = await prisma.forexGoal.update({
        where: { id: existing.id },
        data: {
          title: parsed.title,
          category: parsed.category,
          measureBy: parsed.measureBy,
          targetValue: parsed.targetValue,
          manualProgress: parsed.manualProgress,
          startDate,
          deadline,
          routineScope: parsed.routineScope,
        },
        select: { id: true },
      });
      revalidateRoutineViews();
      return ok({ id: updated.id }, "Goal updated.");
    }

    const created = await prisma.forexGoal.create({
      data: {
        userId: user.id,
        title: parsed.title,
        category: parsed.category,
        measureBy: parsed.measureBy,
        targetValue: parsed.targetValue,
        manualProgress: parsed.manualProgress,
        startDate,
        deadline,
        routineScope: parsed.routineScope,
      },
      select: { id: true },
    });

    revalidateRoutineViews();
    return ok({ id: created.id }, "Goal created.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function incrementManualGoalAction(
  goalId: string,
  nextValue: number
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexGoal.findFirst({
      where: { id: goalId, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppActionError("Goal not found.", "NOT_FOUND");
    }

    await prisma.forexGoal.update({
      where: { id: existing.id },
      data: { manualProgress: Math.max(0, nextValue) },
    });
    revalidateRoutineViews();
    return ok(undefined, "Goal progress updated.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteForexGoalAction(
  goalId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexGoal.findFirst({
      where: { id: goalId, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppActionError("Goal not found.", "NOT_FOUND");
    }
    await prisma.forexGoal.delete({ where: { id: existing.id } });
    revalidateRoutineViews();
    return ok(undefined, "Goal deleted.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function upsertDailyEntryAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = forexDailyEntrySchema.parse(input);

    if (parsed.id) {
      const existing = await prisma.forexDailyEntry.findFirst({
        where: { id: parsed.id, userId: user.id },
        select: { id: true },
      });
      if (!existing) {
        throw new AppActionError("Journal entry not found.", "NOT_FOUND");
      }
      const updated = await prisma.forexDailyEntry.update({
        where: { id: existing.id },
        data: {
          dateKey: parsed.dateKey,
          title: parsed.title,
          gratitude: parsed.gratitude || null,
          battlePlanJson: parsed.battlePlan,
          focusTasksJson: parsed.focusTasks,
          mood: parsed.mood,
          affirmation: parsed.affirmation || null,
          tagsJson: parsed.tags,
          notes: parsed.notes || null,
        },
        select: { id: true },
      });
      revalidateRoutineViews();
      return ok({ id: updated.id }, "Daily entry updated.");
    }

    const created = await prisma.forexDailyEntry.create({
      data: {
        userId: user.id,
        dateKey: parsed.dateKey,
        title: parsed.title,
        gratitude: parsed.gratitude || null,
        battlePlanJson: parsed.battlePlan,
        focusTasksJson: parsed.focusTasks,
        mood: parsed.mood,
        affirmation: parsed.affirmation || null,
        tagsJson: parsed.tags,
        notes: parsed.notes || null,
      },
      select: { id: true },
    });

    revalidateRoutineViews();
    return ok({ id: created.id }, "Daily journal entry saved.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteDailyEntryAction(
  entryId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexDailyEntry.findFirst({
      where: { id: entryId, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppActionError("Journal entry not found.", "NOT_FOUND");
    }
    await prisma.forexDailyEntry.delete({ where: { id: existing.id } });
    revalidateRoutineViews();
    return ok(undefined, "Daily entry deleted.");
  } catch (error) {
    return handleActionError(error);
  }
}
