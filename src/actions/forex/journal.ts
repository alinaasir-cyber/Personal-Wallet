"use server";

import { revalidatePath } from "next/cache";
import { ActionResult, AppActionError, handleActionError, ok } from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { computeTradeGrade, seedForexDefaultsForUser } from "@/lib/forex-defaults";
import {
  forexChecklistSchema,
  forexPairSchema,
  forexTradeSchema,
} from "@/lib/forex-validations";
import { prisma } from "@/lib/prisma";

function revalidateTradeViews() {
  revalidatePath("/forex");
  revalidatePath("/forex/journal");
  revalidatePath("/forex/accounts");
  revalidatePath("/forex/routine");
  revalidatePath("/forex/payouts/journal");
}

export async function addForexPairAction(
  input: unknown
): Promise<ActionResult<{ id: string; symbol: string }>> {
  try {
    const user = await requireUserAction();
    await seedForexDefaultsForUser(user.id);
    const parsed = forexPairSchema.parse(input);

    const existing = await prisma.forexPair.findFirst({
      where: { userId: user.id, symbol: parsed.symbol },
      select: { id: true },
    });

    if (existing) {
      throw new AppActionError(`${parsed.symbol} is already in your pairs list.`, "CONFLICT");
    }

    const created = await prisma.forexPair.create({
      data: { userId: user.id, symbol: parsed.symbol },
      select: { id: true, symbol: true },
    });

    revalidateTradeViews();
    return ok(created, `Added ${created.symbol}.`);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteForexPairAction(
  pairId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const pair = await prisma.forexPair.findFirst({
      where: { id: pairId, userId: user.id },
      select: { id: true },
    });
    if (!pair) {
      throw new AppActionError("Pair not found.", "NOT_FOUND");
    }

    await prisma.forexPair.delete({ where: { id: pair.id } });
    revalidateTradeViews();
    return ok(undefined, "Pair removed.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function createForexChecklistAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = forexChecklistSchema.parse(input);

    const created = await prisma.forexChecklist.create({
      data: {
        userId: user.id,
        name: parsed.name,
        rulesJson: parsed.rules,
        isDefault: false,
      },
      select: { id: true },
    });

    revalidateTradeViews();
    return ok({ id: created.id }, `Checklist "${parsed.name}" created.`);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteForexChecklistAction(
  checklistId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexChecklist.findFirst({
      where: { id: checklistId, userId: user.id },
      select: { id: true, isDefault: true, name: true },
    });
    if (!existing) {
      throw new AppActionError("Checklist not found.", "NOT_FOUND");
    }
    if (existing.isDefault) {
      throw new AppActionError(
        "Default checklist cannot be deleted.",
        "VALIDATION"
      );
    }

    await prisma.forexChecklist.delete({ where: { id: existing.id } });
    revalidateTradeViews();
    return ok(undefined, `Checklist "${existing.name}" deleted.`);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function upsertForexTradeAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    await seedForexDefaultsForUser(user.id);
    const parsed = forexTradeSchema.parse(input);

    const validAccounts =
      parsed.accountIds.length > 0
        ? await prisma.forexAccount.findMany({
            where: { userId: user.id, id: { in: parsed.accountIds } },
            select: { id: true },
          })
        : [];

    let checklistRulesCount = parsed.totalRulesCount;
    let validChecklistId: string | null = null;
    if (parsed.checklistId) {
      const cl = await prisma.forexChecklist.findFirst({
        where: { id: parsed.checklistId, userId: user.id },
        select: { id: true, rulesJson: true },
      });
      if (cl) {
        validChecklistId = cl.id;
        const arr = Array.isArray(cl.rulesJson) ? cl.rulesJson : [];
        checklistRulesCount = arr.length;
      }
    }

    const grade = computeTradeGrade(parsed.checkedRules.length, checklistRulesCount);
    const tradedAt = new Date(`${parsed.tradedAt.slice(0, 10)}T12:00:00.000Z`);

    if (parsed.id) {
      const existing = await prisma.forexTrade.findFirst({
        where: { id: parsed.id, userId: user.id },
        select: { id: true },
      });
      if (!existing) {
        throw new AppActionError("Trade not found.", "NOT_FOUND");
      }

      await prisma.$transaction(async (tx) => {
        await tx.forexTrade.update({
          where: { id: existing.id },
          data: {
            tradedAt,
            dataMode: parsed.dataMode,
            session: parsed.session,
            symbol: parsed.symbol,
            direction: parsed.direction,
            riskPct: parsed.riskPct,
            slPips: parsed.slPips,
            tpPips: parsed.tpPips,
            entryTime: parsed.entryTime || null,
            lots: parsed.lots ?? null,
            entryPrice: parsed.entryPrice ?? null,
            exitPrice: parsed.exitPrice ?? null,
            status: parsed.status,
            pnlUsd: parsed.pnlUsd,
            checklistId: validChecklistId,
            checkedRulesJson: parsed.checkedRules,
            grade,
            psychologyJson: parsed.psychology,
            chartImageUrl: parsed.chartImageUrl || null,
            notes: parsed.notes || null,
          },
        });

        await tx.forexTradeAccount.deleteMany({ where: { tradeId: existing.id } });
        if (validAccounts.length > 0) {
          await tx.forexTradeAccount.createMany({
            data: validAccounts.map((acc) => ({
              tradeId: existing.id,
              accountId: acc.id,
            })),
          });
        }
      });

      revalidateTradeViews();
      return ok({ id: existing.id }, "Trade updated.");
    }

    const lastTrade = await prisma.forexTrade.findFirst({
      where: { userId: user.id },
      orderBy: { tradeNo: "desc" },
      select: { tradeNo: true },
    });
    const nextTradeNo = (lastTrade?.tradeNo ?? 0) + 1;

    const created = await prisma.forexTrade.create({
      data: {
        userId: user.id,
        tradeNo: nextTradeNo,
        tradedAt,
        dataMode: parsed.dataMode,
        session: parsed.session,
        symbol: parsed.symbol,
        direction: parsed.direction,
        riskPct: parsed.riskPct,
        slPips: parsed.slPips,
        tpPips: parsed.tpPips,
        entryTime: parsed.entryTime || null,
        lots: parsed.lots ?? null,
        entryPrice: parsed.entryPrice ?? null,
        exitPrice: parsed.exitPrice ?? null,
        status: parsed.status,
        pnlUsd: parsed.pnlUsd,
        checklistId: validChecklistId,
        checkedRulesJson: parsed.checkedRules,
        grade,
        psychologyJson: parsed.psychology,
        chartImageUrl: parsed.chartImageUrl || null,
        notes: parsed.notes || null,
        accountLinks:
          validAccounts.length > 0
            ? {
                createMany: {
                  data: validAccounts.map((acc) => ({ accountId: acc.id })),
                },
              }
            : undefined,
      },
      select: { id: true },
    });

    revalidateTradeViews();
    return ok({ id: created.id }, `Trade #${nextTradeNo} logged.`);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteForexTradeAction(
  tradeId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexTrade.findFirst({
      where: { id: tradeId, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppActionError("Trade not found.", "NOT_FOUND");
    }

    await prisma.forexTrade.delete({ where: { id: existing.id } });
    revalidateTradeViews();
    return ok(undefined, "Trade deleted.");
  } catch (error) {
    return handleActionError(error);
  }
}
