"use server";

import { revalidatePath } from "next/cache";
import { ActionResult, AppActionError, handleActionError, ok } from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { getLiveCryptoPrices } from "@/lib/crypto";
import { seedDefaultCategoriesForUser } from "@/lib/default-categories";
import { prisma } from "@/lib/prisma";
import { cryptoTradeSchema, manualCryptoPriceSchema } from "@/lib/validations";

function revalidateCryptoViews() {
  revalidatePath("/investments");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
}

export async function createCryptoTradeAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = cryptoTradeSchema.parse(input);
    const coinId = parsed.coinId.toLowerCase();

    await seedDefaultCategoriesForUser(user.id);

    const investmentCategory = await prisma.category.findFirst({
      where: { userId: user.id, domain: "INVESTMENT" },
      include: { subCategories: true },
    });

    if (!investmentCategory) {
      throw new AppActionError("Investment category is missing.", "NOT_FOUND");
    }

    if (parsed.side === "SELL") {
      const priorTrades = await prisma.cryptoTrade.findMany({
        where: { userId: user.id, coinId },
        select: { side: true, quantity: true },
      });
      const held = priorTrades.reduce((acc, t) => {
        const q = Number(t.quantity);
        return t.side === "BUY" ? acc + q : acc - q;
      }, 0);
      if (parsed.quantity > held + 1e-8) {
        throw new AppActionError(
          `You currently hold ${held.toFixed(6)} ${parsed.coinSymbol}. Cannot sell ${parsed.quantity}.`,
          "VALIDATION"
        );
      }
    }

    const totalUsd = Number((parsed.quantity * parsed.entryPriceUsd).toFixed(2));
    const occurredAt = new Date(`${parsed.occurredAt.slice(0, 10)}T12:00:00.000Z`);

    const subCategory =
      investmentCategory.subCategories.find((s) => s.slug === "crypto-spot-buy") ??
      investmentCategory.subCategories[0] ??
      null;

    const created = await prisma.$transaction(async (tx) => {
      const ledgerTx = await tx.transaction.create({
        data: {
          userId: user.id,
          categoryId: investmentCategory.id,
          subCategoryId: subCategory?.id ?? null,
          kind: parsed.side === "BUY" ? "INVESTMENT" : "INCOME",
          title: `${parsed.side === "BUY" ? "Bought" : "Sold"} ${parsed.quantity} ${parsed.coinSymbol}`,
          amountUsd: totalUsd,
          occurredAt,
          notes: parsed.notes || `${parsed.coinName} @ $${parsed.entryPriceUsd}`,
        },
      });

      const trade = await tx.cryptoTrade.create({
        data: {
          userId: user.id,
          transactionId: ledgerTx.id,
          coinId,
          coinSymbol: parsed.coinSymbol,
          coinName: parsed.coinName,
          side: parsed.side,
          quantity: parsed.quantity,
          entryPriceUsd: parsed.entryPriceUsd,
          totalUsd,
          occurredAt,
          notes: parsed.notes || null,
        },
      });

      return trade;
    });

    // Trigger background live price fetch so portfolio shows fresh current price immediately
    await getLiveCryptoPrices([{ coinId, coinSymbol: parsed.coinSymbol }], true);

    revalidateCryptoViews();
    return ok(
      { id: created.id },
      `${parsed.side === "BUY" ? "Purchase" : "Sale"} of ${parsed.coinSymbol} recorded.`
    );
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteCryptoTradeAction(
  tradeId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();

    const trade = await prisma.cryptoTrade.findFirst({
      where: { id: tradeId, userId: user.id },
      select: { id: true, transactionId: true },
    });

    if (!trade) {
      throw new AppActionError("Crypto trade not found.", "NOT_FOUND");
    }

    if (trade.transactionId) {
      await prisma.transaction.delete({ where: { id: trade.transactionId } });
    } else {
      await prisma.cryptoTrade.delete({ where: { id: trade.id } });
    }

    revalidateCryptoViews();
    return ok(undefined, "Crypto trade deleted.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function refreshCryptoPricesAction(): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const trades = await prisma.cryptoTrade.findMany({
      where: { userId: user.id },
      select: { coinId: true, coinSymbol: true },
    });

    if (trades.length === 0) {
      return ok(undefined, "Add a coin first to fetch live prices.");
    }

    await getLiveCryptoPrices(trades, true);
    revalidateCryptoViews();
    return ok(undefined, "Live crypto prices refreshed.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function setManualCryptoPriceAction(
  input: unknown
): Promise<ActionResult<void>> {
  try {
    await requireUserAction();
    const parsed = manualCryptoPriceSchema.parse(input);
    const coinId = parsed.coinId.toLowerCase();

    await prisma.cryptoPriceCache.upsert({
      where: { coinId },
      create: {
        coinId,
        coinSymbol: parsed.coinSymbol,
        priceUsd: parsed.priceUsd,
      },
      update: {
        coinSymbol: parsed.coinSymbol,
        priceUsd: parsed.priceUsd,
      },
    });

    revalidateCryptoViews();
    return ok(undefined, `Updated current price for ${parsed.coinSymbol}.`);
  } catch (error) {
    return handleActionError(error);
  }
}
