"use server";

import { revalidatePath } from "next/cache";
import { ActionResult, AppActionError, handleActionError, ok } from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { seedDefaultCategoriesForUser } from "@/lib/default-categories";
import { forexPayoutSchema } from "@/lib/forex-validations";
import { prisma } from "@/lib/prisma";

function revalidatePayoutViews() {
  revalidatePath("/forex");
  revalidatePath("/forex/payouts");
  revalidatePath("/forex/payouts/journal");
  revalidatePath("/forex/accounts");
  revalidatePath("/forex/routine");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
}

const IGNORED_SUBDOMAINS = new Set([
  "www",
  "app",
  "dashboard",
  "dash",
  "my",
  "portal",
  "trade",
  "trading",
  "platform",
  "client",
  "clients",
  "member",
  "members",
  "login",
  "web",
  "secure",
  "hub",
]);

function inferPropFirm(website: string | null, accountName: string): string {
  if (website?.trim()) {
    const host = website
      .trim()
      .replace(/^https?:\/\//i, "")
      .split(/[/?#]/)[0];
    const parts = host
      .split(".")
      .map((p) => p.trim())
      .filter(Boolean);
    const nonTld = parts.length > 1 ? parts.slice(0, -1) : parts;
    const match = nonTld.find((p) => !IGNORED_SUBDOMAINS.has(p.toLowerCase()));
    const picked = match ?? nonTld[nonTld.length - 1] ?? parts[0];
    if (picked) return picked.toUpperCase();
  }
  return accountName.split(/\s+/)[0] || "Prop Firm";
}

export async function upsertForexPayoutAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = forexPayoutSchema.parse(input);

    const account = await prisma.forexAccount.findFirst({
      where: { id: parsed.accountId, userId: user.id },
      include: {
        tradeLinks: {
          include: { trade: { select: { pnlUsd: true, dataMode: true } } },
        },
        payouts: {
          where: parsed.id ? { id: { not: parsed.id } } : undefined,
          select: { payoutAmount: true, status: true },
        },
      },
    });

    if (!account) {
      throw new AppActionError("Selected trading account was not found.", "NOT_FOUND");
    }

    const totalLivePnl = account.tradeLinks
      .filter((l) => l.trade.dataMode === "LIVE")
      .reduce((s, l) => s + Number(l.trade.pnlUsd), 0);
    const currentPhasePnl = totalLivePnl - Number(account.phaseStartPnl ?? 0);

    const priorPaidOut = account.payouts
      .filter((p) => p.status !== "DENIED")
      .reduce((s, p) => s + Number(p.payoutAmount), 0);

    const availableProfit =
      account.accountType === "TRIAL" ||
      (account.accountType === "PROP_CHALLENGE" && account.status !== "Funded")
        ? 0
        : Math.max(0, currentPhasePnl - priorPaidOut);
    const splitPercent = account.splitPercent ?? 100;
    const traderShare = Number(((parsed.payoutAmount * splitPercent) / 100).toFixed(2));
    const propFirm =
      parsed.propFirm?.trim() || inferPropFirm(account.website, account.name);
    const requestDate = new Date(`${parsed.requestDate.slice(0, 10)}T12:00:00.000Z`);
    const payoutDate = new Date(`${parsed.payoutDate.slice(0, 10)}T12:00:00.000Z`);

    await seedDefaultCategoriesForUser(user.id);
    const incomeCategory = await prisma.category.findFirst({
      where: { userId: user.id, domain: "INCOME" },
      include: { subCategories: true },
    });

    let forexSubCategoryId: string | null = null;
    if (incomeCategory && parsed.status === "PAID" && parsed.syncToIncome) {
      let sub = incomeCategory.subCategories.find((s) => s.slug === "forex-payouts");
      if (!sub) {
        sub = await prisma.subCategory.create({
          data: {
            userId: user.id,
            categoryId: incomeCategory.id,
            name: "Forex Payouts",
            slug: "forex-payouts",
            isDefault: false,
          },
        });
      }
      forexSubCategoryId = sub.id;
    }

    if (parsed.id) {
      const existing = await prisma.forexPayout.findFirst({
        where: { id: parsed.id, userId: user.id },
        select: { id: true, transactionId: true },
      });
      if (!existing) {
        throw new AppActionError("Payout record not found.", "NOT_FOUND");
      }

      await prisma.$transaction(async (tx) => {
        let nextTransactionId = existing.transactionId;
        if (parsed.status === "PAID" && parsed.syncToIncome && incomeCategory) {
          if (nextTransactionId) {
            await tx.transaction.update({
              where: { id: nextTransactionId },
              data: {
                title: `Forex Payout: ${propFirm} (${account.name})`,
                amountUsd: traderShare,
                occurredAt: payoutDate,
                notes: parsed.notes || `Method: ${parsed.paymentMethod}`,
              },
            });
          } else {
            const createdTx = await tx.transaction.create({
              data: {
                userId: user.id,
                categoryId: incomeCategory.id,
                subCategoryId: forexSubCategoryId,
                kind: "INCOME",
                title: `Forex Payout: ${propFirm} (${account.name})`,
                amountUsd: traderShare,
                occurredAt: payoutDate,
                notes: parsed.notes || `Method: ${parsed.paymentMethod}`,
              },
            });
            nextTransactionId = createdTx.id;
          }
        } else if (nextTransactionId) {
          await tx.transaction.delete({ where: { id: nextTransactionId } });
          nextTransactionId = null;
        }

        await tx.forexPayout.update({
          where: { id: existing.id },
          data: {
            accountId: account.id,
            transactionId: nextTransactionId,
            propFirm,
            accountName: account.name,
            accountSize: account.startingBalance,
            availableProfit,
            payoutAmount: parsed.payoutAmount,
            splitPercent,
            traderShare,
            requestDate,
            payoutDate,
            status: parsed.status,
            paymentMethod: parsed.paymentMethod,
            notes: parsed.notes || null,
          },
        });
      });

      revalidatePayoutViews();
      return ok({ id: existing.id }, "Payout updated.");
    }

    const created = await prisma.$transaction(async (tx) => {
      let transactionId: string | null = null;
      if (parsed.status === "PAID" && parsed.syncToIncome && incomeCategory) {
        const incomeTx = await tx.transaction.create({
          data: {
            userId: user.id,
            categoryId: incomeCategory.id,
            subCategoryId: forexSubCategoryId,
            kind: "INCOME",
            title: `Forex Payout: ${propFirm} (${account.name})`,
            amountUsd: traderShare,
            occurredAt: payoutDate,
            notes: parsed.notes || `Method: ${parsed.paymentMethod}`,
          },
        });
        transactionId = incomeTx.id;
      }

      return tx.forexPayout.create({
        data: {
          userId: user.id,
          accountId: account.id,
          transactionId,
          propFirm,
          accountName: account.name,
          accountSize: account.startingBalance,
          availableProfit,
          payoutAmount: parsed.payoutAmount,
          splitPercent,
          traderShare,
          requestDate,
          payoutDate,
          status: parsed.status,
          paymentMethod: parsed.paymentMethod,
          notes: parsed.notes || null,
        },
        select: { id: true },
      });
    });

    revalidatePayoutViews();
    return ok({ id: created.id }, "Payout recorded.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteForexPayoutAction(
  payoutId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexPayout.findFirst({
      where: { id: payoutId, userId: user.id },
      select: { id: true, transactionId: true },
    });
    if (!existing) {
      throw new AppActionError("Payout not found.", "NOT_FOUND");
    }

    await prisma.$transaction(async (tx) => {
      await tx.forexPayout.delete({ where: { id: existing.id } });
      if (existing.transactionId) {
        await tx.transaction.delete({ where: { id: existing.transactionId } });
      }
    });

    revalidatePayoutViews();
    return ok(undefined, "Payout deleted.");
  } catch (error) {
    return handleActionError(error);
  }
}
