import {
  CryptoPortfolioClient,
  CryptoTradeRow,
} from "@/components/finance/CryptoPortfolioClient";
import { requireUser } from "@/lib/auth";
import { buildPortfolioPositions, getLiveCryptoPrices } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

export default async function InvestmentsPage() {
  const user = await requireUser();

  const rawTrades = await prisma.cryptoTrade.findMany({
    where: { userId: user.id },
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
  });

  const priceMap = await getLiveCryptoPrices(rawTrades);
  const positions = buildPortfolioPositions(rawTrades, priceMap);

  const trades: CryptoTradeRow[] = rawTrades.map((t) => ({
    id: t.id,
    coinId: t.coinId,
    coinSymbol: t.coinSymbol,
    coinName: t.coinName,
    side: t.side,
    quantity: Number(t.quantity),
    entryPriceUsd: Number(t.entryPriceUsd),
    totalUsd: Number(t.totalUsd),
    occurredAt: t.occurredAt.toISOString(),
    notes: t.notes,
  }));

  return <CryptoPortfolioClient positions={positions} trades={trades} />;
}
