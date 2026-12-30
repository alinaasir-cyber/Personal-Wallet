import { CryptoTrade } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface LivePriceData {
  coinId: string;
  priceUsd: number;
  change24h: number | null;
  updatedAt: string;
  source: "live" | "cache";
}

export interface PortfolioPosition {
  coinId: string;
  coinSymbol: string;
  coinName: string;
  quantityHeld: number;
  avgEntryPriceUsd: number;
  costBasisUsd: number;
  totalBoughtUsd: number;
  totalSoldUsd: number;
  currentPriceUsd: number | null;
  change24h: number | null;
  currentValueUsd: number | null;
  unrealizedPnlUsd: number | null;
  unrealizedPnlPct: number | null;
  priceSource: "live" | "cache" | "unavailable";
  priceUpdatedAt: string | null;
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Fetches live USD prices from CoinGecko for the requested coinIds, falling back
 * to Neon CryptoPriceCache if offline or rate-limited.
 */
export async function getLiveCryptoPrices(
  coins: { coinId: string; coinSymbol: string }[],
  forceRefresh = false
): Promise<Record<string, LivePriceData>> {
  const uniqueCoins = Array.from(
    new Map(coins.map((c) => [c.coinId.toLowerCase(), c])).values()
  );
  if (uniqueCoins.length === 0) return {};

  const ids = uniqueCoins.map((c) => c.coinId.toLowerCase());
  const cachedRows = await prisma.cryptoPriceCache.findMany({
    where: { coinId: { in: ids } },
  });

  const result: Record<string, LivePriceData> = {};
  const now = Date.now();
  const staleIds: string[] = [];

  for (const row of cachedRows) {
    const isFresh = now - row.updatedAt.getTime() < CACHE_TTL_MS;
    result[row.coinId] = {
      coinId: row.coinId,
      priceUsd: Number(row.priceUsd),
      change24h: row.change24h !== null ? Number(row.change24h) : null,
      updatedAt: row.updatedAt.toISOString(),
      source: "cache",
    };
    if (!isFresh || forceRefresh) {
      staleIds.push(row.coinId);
    }
  }

  for (const id of ids) {
    if (!result[id] && !staleIds.includes(id)) {
      staleIds.push(id);
    }
  }

  if (staleIds.length > 0) {
    try {
      const url = new URL("https://api.coingecko.com/api/v3/simple/price");
      url.searchParams.set("ids", staleIds.join(","));
      url.searchParams.set("vs_currencies", "usd");
      url.searchParams.set("include_24hr_change", "true");

      const res = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(6000),
      });

      if (res.ok) {
        const data = (await res.json()) as Record<
          string,
          { usd?: number; usd_24h_change?: number }
        >;

        for (const coin of uniqueCoins) {
          const entry = data[coin.coinId.toLowerCase()];
          if (entry && typeof entry.usd === "number" && entry.usd > 0) {
            const change24h =
              typeof entry.usd_24h_change === "number" ? entry.usd_24h_change : null;

            const saved = await prisma.cryptoPriceCache.upsert({
              where: { coinId: coin.coinId.toLowerCase() },
              create: {
                coinId: coin.coinId.toLowerCase(),
                coinSymbol: coin.coinSymbol.toUpperCase(),
                priceUsd: entry.usd,
                change24h,
              },
              update: {
                coinSymbol: coin.coinSymbol.toUpperCase(),
                priceUsd: entry.usd,
                change24h,
              },
            });

            result[coin.coinId.toLowerCase()] = {
              coinId: coin.coinId.toLowerCase(),
              priceUsd: entry.usd,
              change24h,
              updatedAt: saved.updatedAt.toISOString(),
              source: "live",
            };
          }
        }
      }
    } catch (err) {
      console.warn("[CryptoPriceFetch] Falling back to cached prices:", err);
    }
  }

  return result;
}

/**
 * Aggregates chronological CryptoTrade records into live portfolio positions
 * using weighted-average cost basis.
 */
export function buildPortfolioPositions(
  trades: CryptoTrade[],
  priceMap: Record<string, LivePriceData>
): PortfolioPosition[] {
  const ordered = [...trades].sort(
    (a, b) => a.occurredAt.getTime() - b.occurredAt.getTime()
  );

  const map = new Map<
    string,
    {
      coinId: string;
      coinSymbol: string;
      coinName: string;
      quantityHeld: number;
      costBasisUsd: number;
      totalBoughtUsd: number;
      totalSoldUsd: number;
    }
  >();

  for (const t of ordered) {
    const key = t.coinId.toLowerCase();
    const pos = map.get(key) ?? {
      coinId: key,
      coinSymbol: t.coinSymbol.toUpperCase(),
      coinName: t.coinName,
      quantityHeld: 0,
      costBasisUsd: 0,
      totalBoughtUsd: 0,
      totalSoldUsd: 0,
    };

    const qty = Number(t.quantity);
    const total = Number(t.totalUsd);

    if (t.side === "BUY") {
      pos.quantityHeld += qty;
      pos.costBasisUsd += total;
      pos.totalBoughtUsd += total;
    } else {
      const avgCost = pos.quantityHeld > 0 ? pos.costBasisUsd / pos.quantityHeld : 0;
      const soldQty = Math.min(qty, pos.quantityHeld);
      pos.quantityHeld = Math.max(0, pos.quantityHeld - soldQty);
      pos.costBasisUsd = Math.max(0, pos.costBasisUsd - avgCost * soldQty);
      pos.totalSoldUsd += total;
    }

    map.set(key, pos);
  }

  return Array.from(map.values())
    .map((pos) => {
      const avgEntryPriceUsd =
        pos.quantityHeld > 0 ? pos.costBasisUsd / pos.quantityHeld : 0;
      const live = priceMap[pos.coinId];
      const currentPriceUsd = live ? live.priceUsd : null;
      const currentValueUsd =
        currentPriceUsd !== null ? pos.quantityHeld * currentPriceUsd : null;
      const unrealizedPnlUsd =
        currentValueUsd !== null ? currentValueUsd - pos.costBasisUsd : null;
      const unrealizedPnlPct =
        unrealizedPnlUsd !== null && pos.costBasisUsd > 0
          ? (unrealizedPnlUsd / pos.costBasisUsd) * 100
          : null;

      const priceSource: PortfolioPosition["priceSource"] = live
        ? live.source
        : "unavailable";

      return {
        ...pos,
        avgEntryPriceUsd,
        currentPriceUsd,
        change24h: live?.change24h ?? null,
        currentValueUsd,
        unrealizedPnlUsd,
        unrealizedPnlPct,
        priceSource,
        priceUpdatedAt: live?.updatedAt ?? null,
      };
    })
    .sort((a, b) => (b.currentValueUsd ?? b.costBasisUsd) - (a.currentValueUsd ?? a.costBasisUsd));
}
