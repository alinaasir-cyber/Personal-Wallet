import { seedForexDefaultsForUser } from "@/lib/forex-defaults";
import { prisma } from "@/lib/prisma";

export interface SerializedForexAccount {
  id: string;
  name: string;
  accountType: "REAL" | "PROP_CHALLENGE" | "TRIAL";
  challengeType: string | null;
  website: string | null;
  splitPercent: number | null;
  drawdownAllowedPct: number | null;
  targetPct: number | null;
  status: string;
  startingBalance: number;
  phaseStartPnl: number;
  livePnlUsd: number;
  currentPhasePnlUsd: number;
  backtestPnlUsd: number;
  paidOutUsd: number;
  currentEquityUsd: number;
  availableProfitUsd: number;
  tradesCount: number;
  createdAt: string;
}

export interface SerializedForexTrade {
  id: string;
  tradeNo: number;
  tradedAt: string;
  dataMode: "LIVE" | "BACKTEST";
  session: string;
  symbol: string;
  direction: "BUY" | "SELL";
  riskPct: number;
  slPips: number;
  tpPips: number;
  entryTime: string | null;
  lots: number | null;
  entryPrice: number | null;
  exitPrice: number | null;
  status: "ACTIVE" | "WIN" | "LOSS" | "BE";
  pnlUsd: number;
  checklistId: string | null;
  checkedRules: string[];
  grade: string;
  psychology: string[];
  chartImageUrl: string | null;
  notes: string | null;
  accountIds: string[];
  accountNames: string[];
}

export interface SerializedForexPayout {
  id: string;
  accountId: string;
  transactionId: string | null;
  propFirm: string;
  accountName: string;
  accountSize: number;
  availableProfit: number;
  payoutAmount: number;
  splitPercent: number;
  traderShare: number;
  requestDate: string;
  payoutDate: string;
  status: "PENDING" | "APPROVED" | "PAID" | "DENIED";
  paymentMethod: string;
  notes: string | null;
}

export async function getForexAccountsWithStats(
  userId: string
): Promise<SerializedForexAccount[]> {
  const accounts = await prisma.forexAccount.findMany({
    where: { userId },
    include: {
      tradeLinks: {
        include: {
          trade: { select: { pnlUsd: true, dataMode: true } },
        },
      },
      payouts: {
        select: { payoutAmount: true, status: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return accounts.map((acc) => {
    const startingBalance = Number(acc.startingBalance);
    const phaseStartPnl = Number(acc.phaseStartPnl ?? 0);
    const livePnlUsd = acc.tradeLinks
      .filter((l) => l.trade.dataMode === "LIVE")
      .reduce((s, l) => s + Number(l.trade.pnlUsd), 0);
    const currentPhasePnlUsd = livePnlUsd - phaseStartPnl;
    const backtestPnlUsd = acc.tradeLinks
      .filter((l) => l.trade.dataMode === "BACKTEST")
      .reduce((s, l) => s + Number(l.trade.pnlUsd), 0);
    const paidOutUsd = acc.payouts
      .filter((p) => p.status !== "DENIED")
      .reduce((s, p) => s + Number(p.payoutAmount), 0);

    return {
      id: acc.id,
      name: acc.name,
      accountType: acc.accountType,
      challengeType: acc.challengeType,
      website: acc.website,
      splitPercent: acc.splitPercent,
      drawdownAllowedPct:
        acc.drawdownAllowedPct !== null ? Number(acc.drawdownAllowedPct) : null,
      targetPct: acc.targetPct !== null ? Number(acc.targetPct) : null,
      status: acc.status,
      startingBalance,
      phaseStartPnl,
      livePnlUsd,
      currentPhasePnlUsd,
      backtestPnlUsd,
      paidOutUsd,
      currentEquityUsd: startingBalance + currentPhasePnlUsd - paidOutUsd,
      availableProfitUsd:
        acc.accountType === "TRIAL" ||
        (acc.accountType === "PROP_CHALLENGE" && acc.status !== "Funded")
          ? 0
          : Math.max(0, currentPhasePnlUsd - paidOutUsd),
      tradesCount: acc.tradeLinks.length,
      createdAt: acc.createdAt.toISOString(),
    };
  });
}

export async function getForexTradesAndConfig(userId: string) {
  await seedForexDefaultsForUser(userId);

  const [rawTrades, pairs, checklists, accounts] = await Promise.all([
    prisma.forexTrade.findMany({
      where: { userId },
      include: {
        accountLinks: {
          include: { account: { select: { id: true, name: true } } },
        },
      },
      orderBy: [{ tradedAt: "desc" }, { tradeNo: "desc" }],
    }),
    prisma.forexPair.findMany({
      where: { userId },
      orderBy: { symbol: "asc" },
      select: { id: true, symbol: true },
    }),
    prisma.forexChecklist.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    }),
    getForexAccountsWithStats(userId),
  ]);

  const trades: SerializedForexTrade[] = rawTrades.map((t) => ({
    id: t.id,
    tradeNo: t.tradeNo,
    tradedAt: t.tradedAt.toISOString(),
    dataMode: t.dataMode,
    session: t.session,
    symbol: t.symbol,
    direction: t.direction,
    riskPct: Number(t.riskPct),
    slPips: Number(t.slPips),
    tpPips: Number(t.tpPips),
    entryTime: t.entryTime,
    lots: t.lots !== null ? Number(t.lots) : null,
    entryPrice: t.entryPrice !== null ? Number(t.entryPrice) : null,
    exitPrice: t.exitPrice !== null ? Number(t.exitPrice) : null,
    status: t.status,
    pnlUsd: Number(t.pnlUsd),
    checklistId: t.checklistId,
    checkedRules: Array.isArray(t.checkedRulesJson)
      ? t.checkedRulesJson.filter((x): x is string => typeof x === "string")
      : [],
    grade: t.grade,
    psychology: Array.isArray(t.psychologyJson)
      ? t.psychologyJson.filter((x): x is string => typeof x === "string")
      : [],
    chartImageUrl: t.chartImageUrl,
    notes: t.notes,
    accountIds: t.accountLinks.map((l) => l.account.id),
    accountNames: t.accountLinks.map((l) => l.account.name),
  }));

  const serializedChecklists = checklists.map((c) => ({
    id: c.id,
    name: c.name,
    isDefault: c.isDefault,
    rules: Array.isArray(c.rulesJson)
      ? c.rulesJson.filter((x): x is string => typeof x === "string")
      : [],
  }));

  return {
    trades,
    pairs,
    checklists: serializedChecklists,
    accounts,
  };
}

export async function getForexPayouts(userId: string): Promise<SerializedForexPayout[]> {
  const rows = await prisma.forexPayout.findMany({
    where: { userId },
    orderBy: [{ payoutDate: "desc" }, { createdAt: "desc" }],
  });

  return rows.map((p) => ({
    id: p.id,
    accountId: p.accountId,
    transactionId: p.transactionId,
    propFirm: p.propFirm,
    accountName: p.accountName,
    accountSize: Number(p.accountSize),
    availableProfit: Number(p.availableProfit),
    payoutAmount: Number(p.payoutAmount),
    splitPercent: p.splitPercent,
    traderShare: Number(p.traderShare),
    requestDate: p.requestDate.toISOString(),
    payoutDate: p.payoutDate.toISOString(),
    status: p.status,
    paymentMethod: p.paymentMethod,
    notes: p.notes,
  }));
}

export interface SerializedAccountOverviewTrade {
  id: string;
  tradeNo: number;
  tradedAt: string;
  symbol: string;
  direction: "BUY" | "SELL";
  status: "ACTIVE" | "WIN" | "LOSS" | "BE";
  pnlUsd: number;
  grade: string;
  accountIds: string[];
}

export async function getForexAccountOverviewTrades(
  userId: string
): Promise<SerializedAccountOverviewTrade[]> {
  const rows = await prisma.forexTrade.findMany({
    where: { userId, dataMode: "LIVE" },
    select: {
      id: true,
      tradeNo: true,
      tradedAt: true,
      symbol: true,
      direction: true,
      status: true,
      pnlUsd: true,
      grade: true,
      accountLinks: {
        select: { accountId: true },
      },
    },
    orderBy: [{ tradedAt: "desc" }, { tradeNo: "desc" }],
  });

  return rows.map((t) => ({
    id: t.id,
    tradeNo: t.tradeNo,
    tradedAt: t.tradedAt.toISOString(),
    symbol: t.symbol,
    direction: t.direction,
    status: t.status,
    pnlUsd: Number(t.pnlUsd),
    grade: t.grade,
    accountIds: t.accountLinks.map((l) => l.accountId),
  }));
}
