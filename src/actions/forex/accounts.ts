"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { ActionResult, AppActionError, handleActionError, ok } from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { forexAccountSchema } from "@/lib/forex-validations";
import { prisma } from "@/lib/prisma";

const advancePhaseSchema = z.object({
  accountId: z.string().min(1, "Account ID is required."),
  nextTargetPct: z.coerce
    .number()
    .min(0.1, "Target (%) must be at least 0.1%.")
    .max(100, "Target (%) must be 100% or less."),
});

function revalidateAccountViews() {
  revalidatePath("/forex");
  revalidatePath("/forex/accounts");
  revalidatePath("/forex/journal");
  revalidatePath("/forex/payouts");
  revalidatePath("/forex/payouts/journal");
  revalidatePath("/forex/routine");
}

export async function upsertForexAccountAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = forexAccountSchema.parse(input);

    const payload = {
      userId: user.id,
      name: parsed.name,
      accountType: parsed.accountType,
      challengeType:
        parsed.accountType === "PROP_CHALLENGE" ? parsed.challengeType || "Phase 1" : null,
      website: parsed.website || null,
      splitPercent:
        parsed.accountType === "TRIAL" ? null : (parsed.splitPercent ?? 80),
      drawdownAllowedPct:
        parsed.accountType === "REAL" ? null : (parsed.drawdownAllowedPct ?? null),
      targetPct: parsed.accountType === "REAL" ? null : (parsed.targetPct ?? null),
      status: parsed.status,
      startingBalance: parsed.startingBalance,
    };

    if (parsed.id) {
      const existing = await prisma.forexAccount.findFirst({
        where: { id: parsed.id, userId: user.id },
        select: { id: true },
      });
      if (!existing) {
        throw new AppActionError("Trading account not found.", "NOT_FOUND");
      }
      const updated = await prisma.forexAccount.update({
        where: { id: existing.id },
        data: payload,
        select: { id: true },
      });
      revalidateAccountViews();
      return ok({ id: updated.id }, "Trading account updated.");
    }

    const created = await prisma.forexAccount.create({
      data: payload,
      select: { id: true },
    });
    revalidateAccountViews();
    return ok({ id: created.id }, "Trading account created.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteForexAccountAction(
  accountId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexAccount.findFirst({
      where: { id: accountId, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppActionError("Trading account not found.", "NOT_FOUND");
    }

    await prisma.forexAccount.delete({ where: { id: existing.id } });
    revalidateAccountViews();
    return ok(undefined, "Trading account removed.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function advanceForexAccountToPhase2Action(
  input: unknown
): Promise<ActionResult<{ id: string; status: string; targetPct: number }>> {
  try {
    const user = await requireUserAction();
    const parsed = advancePhaseSchema.parse(input);

    const existing = await prisma.forexAccount.findFirst({
      where: { id: parsed.accountId, userId: user.id },
      select: {
        id: true,
        name: true,
        accountType: true,
        status: true,
        tradeLinks: {
          select: {
            trade: { select: { pnlUsd: true, dataMode: true } },
          },
        },
      },
    });
    if (!existing) {
      throw new AppActionError("Trading account not found.", "NOT_FOUND");
    }
    if (existing.accountType !== "PROP_CHALLENGE") {
      throw new AppActionError(
        "Only prop challenge accounts can advance to Phase 2.",
        "VALIDATION"
      );
    }

    const totalLivePnlUsd = existing.tradeLinks
      .filter((l) => l.trade.dataMode === "LIVE")
      .reduce((s, l) => s + Number(l.trade.pnlUsd), 0);

    const updated = await prisma.forexAccount.update({
      where: { id: existing.id },
      data: {
        status: "Phase 2",
        challengeType: "Phase 2",
        targetPct: parsed.nextTargetPct,
        phaseStartPnl: totalLivePnlUsd,
      },
      select: { id: true, status: true, targetPct: true },
    });

    revalidateAccountViews();
    return ok(
      {
        id: updated.id,
        status: updated.status,
        targetPct: Number(updated.targetPct ?? parsed.nextTargetPct),
      },
      `${existing.name} advanced to Phase 2 (${parsed.nextTargetPct}% target).`
    );
  } catch (error) {
    return handleActionError(error);
  }
}

export async function advanceForexAccountToFundedAction(
  accountId: string
): Promise<ActionResult<{ id: string; name: string; startingBalance: number }>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexAccount.findFirst({
      where: { id: accountId, userId: user.id },
      select: {
        id: true,
        name: true,
        accountType: true,
        status: true,
        startingBalance: true,
        tradeLinks: {
          select: {
            trade: { select: { pnlUsd: true, dataMode: true } },
          },
        },
      },
    });
    if (!existing) {
      throw new AppActionError("Trading account not found.", "NOT_FOUND");
    }
    if (existing.accountType !== "PROP_CHALLENGE" || existing.status !== "Phase 2") {
      throw new AppActionError(
        "Account is not in Phase 2.",
        "VALIDATION"
      );
    }

    const totalLivePnlUsd = existing.tradeLinks
      .filter((l) => l.trade.dataMode === "LIVE")
      .reduce((s, l) => s + Number(l.trade.pnlUsd), 0);

    await prisma.forexAccount.update({
      where: { id: existing.id },
      data: {
        status: "Funded",
        challengeType: "Funded",
        targetPct: null,
        phaseStartPnl: totalLivePnlUsd,
      },
    });

    revalidateAccountViews();
    return ok(
      {
        id: existing.id,
        name: existing.name,
        startingBalance: Number(existing.startingBalance),
      },
      `${existing.name} has transitioned to Funded!`
    );
  } catch (error) {
    return handleActionError(error);
  }
}
