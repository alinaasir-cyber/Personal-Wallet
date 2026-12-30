"use client";

import { useId, useMemo, useRef, useState, useTransition } from "react";
import {
  Award,
  BarChart3,
  Banknote,
  Calculator,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleDot,
  CloudUpload,
  Diamond,
  Eye,
  ImagePlus,
  Info,
  Link2,
  LayoutGrid,
  ListChecks,
  MapPin,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  Search,
  ShieldCheck,
  Table2,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import {
  advanceForexAccountToFundedAction,
  advanceForexAccountToPhase2Action,
} from "@/actions/forex/accounts";
import {
  addForexPairAction,
  deleteForexPairAction,
  deleteForexTradeAction,
  upsertForexTradeAction,
} from "@/actions/forex/journal";
import { ChecklistSettingsModal } from "@/components/forex/ChecklistSettingsModal";
import { LinkedAccountsPicker } from "@/components/forex/LinkedAccountsPicker";
import {
  PhasePassedModal,
  type PhasePassedCandidate,
} from "@/components/forex/PhasePassedModal";
import { ModalDialog } from "@/components/ui/ModalDialog";
import {
  computeTradeGrade,
  FOREX_PSYCHOLOGY_TAGS,
  FOREX_SESSIONS,
} from "@/lib/forex-defaults";
import {
  SerializedForexAccount,
  SerializedForexTrade,
} from "@/lib/forex-queries";
import { formatDateShort, formatUsd, toDateInputValue } from "@/lib/format";

interface PairItem {
  id: string;
  symbol: string;
}

interface ChecklistItem {
  id: string;
  name: string;
  isDefault: boolean;
  rules: string[];
}

interface ForexJournalClientProps {
  sessionDateLabel: string;
  trades: SerializedForexTrade[];
  pairs: PairItem[];
  checklists: ChecklistItem[];
  accounts: SerializedForexAccount[];
}

export function ForexJournalClient({
  sessionDateLabel,
  trades,
  pairs,
  checklists,
  accounts,
}: ForexJournalClientProps) {
  const tableCaptionId = useId();

  // View & filters
  const [view, setView] = useState<"table" | "gallery" | "calendar">("table");
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pairFilter, setPairFilter] = useState("ALL");
  const [rangeFilter, setRangeFilter] = useState<
    "ALL" | "7" | "14" | "20" | "30" | "CUSTOM"
  >("ALL");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  // Modals
  const [calcOpen, setCalcOpen] = useState(false);
  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [tradeConfirmOpen, setTradeConfirmOpen] = useState(false);
  const [editing, setEditing] = useState<SerializedForexTrade | null>(null);
  const [viewingTrade, setViewingTrade] = useState<SerializedForexTrade | null>(null);
  const [detailsEditingTrade, setDetailsEditingTrade] =
    useState<SerializedForexTrade | null>(null);
  const [detailsStatus, setDetailsStatus] =
    useState<SerializedForexTrade["status"]>("ACTIVE");
  const [detailsEntryTime, setDetailsEntryTime] = useState("");
  const [detailsLots, setDetailsLots] = useState("");
  const [detailsEntryPrice, setDetailsEntryPrice] = useState("");
  const [detailsExitPrice, setDetailsExitPrice] = useState("");
  const [detailsAccountIds, setDetailsAccountIds] = useState<string[]>([]);
  const [detailsPnlInput, setDetailsPnlInput] = useState("");
  const [detailsChartInput, setDetailsChartInput] = useState("");
  const [detailsChartUrl, setDetailsChartUrl] = useState("");
  const [detailsChartPreviewError, setDetailsChartPreviewError] = useState(false);
  const [detailsNotes, setDetailsNotes] = useState("");
  const [phasePassedQueue, setPhasePassedQueue] = useState<
    PhasePassedCandidate[]
  >([]);
  const [phasePassedError, setPhasePassedError] = useState<string | null>(null);
  const [fundedToast, setFundedToast] = useState<{
    title: string;
    subtitle: string;
  } | null>(null);
  const tradeSavedRef = useRef(false);

  // Calculator state
  const [calcBalance, setCalcBalance] = useState("10000");
  const [calcRiskPct, setCalcRiskPct] = useState("1.0");
  const [calcSlPips, setCalcSlPips] = useState("");
  const [calcPair, setCalcPair] = useState(pairs[0]?.symbol ?? "EURUSD");
  const [calcPairs, setCalcPairs] = useState(pairs);
  const [calcPairFormOpen, setCalcPairFormOpen] = useState(false);
  const [newCalcPairSymbol, setNewCalcPairSymbol] = useState("");
  const [calcResult, setCalcResult] = useState<{
    riskAmount: number;
    stopLoss: number;
    recommendedLots: number;
  } | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);

  // Trade form state
  const [tradedAt, setTradedAt] = useState(toDateInputValue());
  const [dataMode, setDataMode] = useState<"LIVE" | "BACKTEST">("LIVE");
  const [session, setSession] = useState<string>("");
  const [symbol, setSymbol] = useState<string>("");
  const [direction, setDirection] = useState<"BUY" | "SELL" | "">("");
  const [riskPct, setRiskPct] = useState("");
  const [slPips, setSlPips] = useState("");
  const [tpPips, setTpPips] = useState("");
  const [entryTime, setEntryTime] = useState("");
  const [lots, setLots] = useState("");
  const [entryPrice, setEntryPrice] = useState("");
  const [exitPrice, setExitPrice] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "WIN" | "LOSS" | "BE">("ACTIVE");
  const [pnlUsd, setPnlUsd] = useState("0");

  // Manage pairs & custom checklist state
  const [managePairsOpen, setManagePairsOpen] = useState(false);
  const [newPairSymbol, setNewPairSymbol] = useState("");

  const defaultChecklist = checklists[0] ?? null;
  const [checklistId, setChecklistId] = useState(defaultChecklist?.id ?? "");
  const [checkedRules, setCheckedRules] = useState<string[]>([]);
  const [newChecklistOpen, setNewChecklistOpen] = useState(false);

  const [psychology, setPsychology] = useState<string[]>([]);
  const [chartImageUrl, setChartImageUrl] = useState("");
  const [appliedChartUrl, setAppliedChartUrl] = useState("");
  const [chartPreviewError, setChartPreviewError] = useState(false);
  const chartFileInputRef = useRef<HTMLInputElement>(null);
  const [notes, setNotes] = useState("");
  const [accountIds, setAccountIds] = useState<string[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeChecklist =
    checklists.find((c) => c.id === checklistId) ?? defaultChecklist;
  const currentRules = activeChecklist?.rules ?? [];
  const viewingChecklist = viewingTrade?.checklistId
    ? checklists.find((checklist) => checklist.id === viewingTrade.checklistId)
    : undefined;
  const viewingRules = viewingChecklist?.rules ?? viewingTrade?.checkedRules ?? [];
  const viewingAccount = viewingTrade
    ? accounts.find((account) => viewingTrade.accountIds.includes(account.id))
    : undefined;
  const checklistRuleCounts = useMemo(
    () => new Map(checklists.map((checklist) => [checklist.id, checklist.rules.length])),
    [checklists]
  );
  const liveGrade = computeTradeGrade(checkedRules.length, currentRules.length);

  const nextTradeNo =
    trades.length > 0 ? Math.max(...trades.map((t) => t.tradeNo)) + 1 : 1;

  const openNewTrade = () => {
    tradeSavedRef.current = false;
    setEditing(null);
    setTradedAt(toDateInputValue());
    setDataMode("LIVE");
    setSession("");
    setSymbol("");
    setDirection("");
    setRiskPct("");
    setSlPips("");
    setTpPips("");
    setEntryTime("");
    setLots("");
    setEntryPrice("");
    setExitPrice("");
    setStatus("ACTIVE");
    setPnlUsd("0");
    setChecklistId(defaultChecklist?.id ?? "");
    setCheckedRules([]);
    setPsychology([]);
    setChartImageUrl("");
    setAppliedChartUrl("");
    setChartPreviewError(false);
    setNotes("");
    setAccountIds([]);
    setError(null);
    setTradeModalOpen(true);
  };

  const openEditTrade = (t: SerializedForexTrade) => {
    setEditing(t);
    setTradedAt(toDateInputValue(t.tradedAt));
    setDataMode(t.dataMode);
    setSession(t.session);
    setSymbol(t.symbol);
    setDirection(t.direction);
    setRiskPct(String(t.riskPct));
    setSlPips(String(t.slPips));
    setTpPips(String(t.tpPips));
    setEntryTime(t.entryTime ?? "");
    setLots(t.lots !== null ? String(t.lots) : "");
    setEntryPrice(t.entryPrice !== null ? String(t.entryPrice) : "");
    setExitPrice(t.exitPrice !== null ? String(t.exitPrice) : "");
    setStatus(t.status);
    setPnlUsd(String(t.pnlUsd));
    setChecklistId(t.checklistId ?? defaultChecklist?.id ?? "");
    setCheckedRules(t.checkedRules);
    setPsychology(t.psychology);
    const savedChart = t.chartImageUrl ?? "";
    setChartImageUrl(savedChart.startsWith("data:image/") ? "" : savedChart);
    setAppliedChartUrl(savedChart);
    setChartPreviewError(false);
    setNotes(t.notes ?? "");
    setAccountIds(t.accountIds);
    setError(null);
    setTradeModalOpen(true);
  };

  const openTradeDetailsEdit = (trade: SerializedForexTrade) => {
    setViewingTrade(null);
    setDetailsEditingTrade(trade);
    setDetailsStatus(trade.status);
    setDetailsEntryTime(trade.entryTime ?? "");
    setDetailsLots(trade.lots !== null ? String(trade.lots) : "");
    setDetailsEntryPrice(
      trade.entryPrice !== null ? String(trade.entryPrice) : ""
    );
    setDetailsExitPrice(
      trade.exitPrice !== null ? String(trade.exitPrice) : ""
    );
    setDetailsAccountIds(trade.accountIds);
    setDetailsPnlInput(
      trade.pnlUsd !== 0 ? String(Math.abs(trade.pnlUsd)) : ""
    );
    setDetailsChartInput(trade.chartImageUrl ?? "");
    setDetailsChartUrl(trade.chartImageUrl ?? "");
    setDetailsChartPreviewError(false);
    setDetailsNotes(trade.notes ?? "");
    setError(null);
  };

  const handleSaveTradeDetails = () => {
    if (!detailsEditingTrade) return;
    setError(null);

    const parsedRawPnl = detailsPnlInput.trim() === "" ? 0 : Number(detailsPnlInput);
    if (!Number.isFinite(parsedRawPnl)) {
      setError("Enter a valid P&L amount.");
      return;
    }
    const normalizedPnlUsd =
      detailsStatus === "LOSS"
        ? -Math.abs(parsedRawPnl)
        : detailsStatus === "WIN"
          ? Math.abs(parsedRawPnl)
          : parsedRawPnl;

    startTransition(async () => {
      const res = await upsertForexTradeAction({
        id: detailsEditingTrade.id,
        tradedAt: detailsEditingTrade.tradedAt.slice(0, 10),
        dataMode: detailsEditingTrade.dataMode,
        session: detailsEditingTrade.session,
        symbol: detailsEditingTrade.symbol,
        direction: detailsEditingTrade.direction,
        riskPct: detailsEditingTrade.riskPct,
        slPips: detailsEditingTrade.slPips,
        tpPips: detailsEditingTrade.tpPips,
        entryTime: detailsEntryTime || null,
        lots: detailsLots ? Number(detailsLots) : null,
        entryPrice: detailsEntryPrice ? Number(detailsEntryPrice) : null,
        exitPrice: detailsExitPrice ? Number(detailsExitPrice) : null,
        status: detailsStatus,
        pnlUsd: normalizedPnlUsd,
        checklistId: detailsEditingTrade.checklistId,
        checkedRules: detailsEditingTrade.checkedRules,
        totalRulesCount: detailsEditingTrade.checklistId
          ? checklistRuleCounts.get(detailsEditingTrade.checklistId) ??
            detailsEditingTrade.checkedRules.length
          : detailsEditingTrade.checkedRules.length,
        psychology: detailsEditingTrade.psychology,
        chartImageUrl: detailsChartUrl || null,
        notes: detailsNotes || null,
        accountIds: detailsAccountIds,
      });

      if (!res.ok) {
        setError(res.message);
        return;
      }

      const newlyPassed: PhasePassedCandidate[] = [];
      const phase2PassedAccounts: SerializedForexAccount[] = [];
      if (detailsEditingTrade.dataMode === "LIVE" && detailsStatus === "WIN") {
        for (const accId of detailsAccountIds) {
          const acc = accounts.find((a) => a.id === accId);
          if (
            !acc ||
            acc.accountType !== "PROP_CHALLENGE" ||
            !acc.targetPct ||
            acc.targetPct <= 0 ||
            acc.startingBalance <= 0
          ) {
            continue;
          }
          const prevTradeContribution = detailsEditingTrade.accountIds.includes(
            acc.id
          )
            ? detailsEditingTrade.pnlUsd
            : 0;
          const projectedPnlUsd =
            acc.currentPhasePnlUsd - prevTradeContribution + normalizedPnlUsd;
          const projectedPct = (projectedPnlUsd / acc.startingBalance) * 100;
          if (projectedPct >= acc.targetPct) {
            if (acc.status === "Phase 1") {
              newlyPassed.push({
                accountId: acc.id,
                accountName: acc.name,
                startingBalance: acc.startingBalance,
                projectedPnlUsd,
                projectedPct,
                phase1TargetPct: acc.targetPct,
              });
            } else if (acc.status === "Phase 2") {
              phase2PassedAccounts.push(acc);
            }
          }
        }
      }

      setDetailsEditingTrade(null);
      if (newlyPassed.length > 0) {
        setPhasePassedError(null);
        setPhasePassedQueue(newlyPassed);
      }
      if (phase2PassedAccounts.length > 0) {
        let lastFunded: { name: string; startingBalance: number } | null = null;
        for (const acc of phase2PassedAccounts) {
          const fundedRes = await advanceForexAccountToFundedAction(acc.id);
          if (fundedRes.ok && fundedRes.data) {
            lastFunded = {
              name: fundedRes.data.name,
              startingBalance: fundedRes.data.startingBalance,
            };
          }
        }
        if (lastFunded) {
          const resetText = `$${Math.round(lastFunded.startingBalance).toLocaleString("en-US")}`;
          setFundedToast({
            title: `🎉 ${lastFunded.name} has transitioned to Funded!`,
            subtitle: `Balance reset to ${resetText}`,
          });
          window.setTimeout(() => {
            setFundedToast((cur) =>
              cur?.title.includes(lastFunded!.name) ? null : cur
            );
          }, 8000);
          try {
            window.sessionStorage.setItem(
              "pw_phase_notice",
              JSON.stringify({
                kind: "funded",
                accountName: lastFunded.name,
                startingBalance: lastFunded.startingBalance,
                createdAt: Date.now(),
              })
            );
          } catch {
            // Ignore storage errors
          }
        }
      }
      setStatusMsg(res.message ?? "Trade details saved.");
    });
  };

  const handleSelectPhase2Target = (accountId: string, nextTargetPct: number) => {
    setPhasePassedError(null);
    const candidate = phasePassedQueue.find((c) => c.accountId === accountId);
    startTransition(async () => {
      const res = await advanceForexAccountToPhase2Action({
        accountId,
        nextTargetPct,
      });
      if (!res.ok) {
        setPhasePassedError(res.message);
        return;
      }
      if (candidate && typeof window !== "undefined") {
        try {
          window.sessionStorage.setItem(
            "pw_phase_notice",
            JSON.stringify({
              kind: "phase2",
              accountId: candidate.accountId,
              accountName: candidate.accountName,
              startingBalance: candidate.startingBalance,
              nextTargetPct,
              createdAt: Date.now(),
            })
          );
        } catch {
          // Ignore storage errors (private mode / quota)
        }
      }
      setStatusMsg(res.message ?? `Account advanced to Phase 2 (${nextTargetPct}%).`);
      setPhasePassedQueue((cur) => cur.slice(1));
    });
  };

  const handleSkipPhasePassed = () => {
    setPhasePassedError(null);
    setPhasePassedQueue((cur) => cur.slice(1));
  };

  const toggleRule = (rule: string) => {
    setCheckedRules((prev) =>
      prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule]
    );
  };

  const togglePsych = (tag: string) => {
    setPsychology((prev) =>
      prev.includes(tag) ? prev.filter((p) => p !== tag) : [...prev, tag]
    );
  };

  const handleChartImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError("Chart image must be 3 MB or smaller.");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("Could not read the selected chart image.");
        return;
      }
      setChartImageUrl("");
      setAppliedChartUrl(reader.result);
      setChartPreviewError(false);
    };
    reader.onerror = () => setError("Could not read the selected chart image.");
    reader.readAsDataURL(file);
  };

  const applyChartImageUrl = () => {
    const value = chartImageUrl.trim();
    if (!value) {
      setAppliedChartUrl("");
      setChartPreviewError(false);
      return;
    }

    try {
      const parsedUrl = new URL(value);
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        setError("Use a direct http(s) image link, or upload an image.");
        return;
      }
    } catch {
      setError("Enter a valid http(s) image link, or upload an image.");
      return;
    }

    setError(null);
    setAppliedChartUrl(value);
    setChartPreviewError(false);
  };

  const handleAddPair = () => {
    if (!newPairSymbol.trim()) return;
    setError(null);
    startTransition(async () => {
      const res = await addForexPairAction({ symbol: newPairSymbol });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setSymbol(res.data.symbol);
      setNewPairSymbol("");
    });
  };

  const handleDeletePair = (id: string) => {
    setError(null);
    startTransition(async () => {
      const res = await deleteForexPairAction(id);
      if (!res.ok) setError(res.message);
    });
  };

  const handleTradeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    if (!direction) {
      setError("Select a trade direction.");
      return;
    }
    setTradeModalOpen(false);
    setTradeConfirmOpen(true);
  };

  const closeTradeConfirmation = () => {
    setTradeConfirmOpen(false);
    if (tradeSavedRef.current) {
      tradeSavedRef.current = false;
      return;
    }
    setTradeModalOpen(true);
  };

  const handleConfirmTrade = () => {
    setError(null);
    const chartUrl = appliedChartUrl || chartImageUrl.trim();
    if (chartUrl && !chartUrl.startsWith("data:image/")) {
      try {
        const parsedUrl = new URL(chartUrl);
        if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
          setError("Enter a direct http(s) image link or upload an image.");
          return;
        }
      } catch {
        setError("Enter a valid image link or upload an image.");
        return;
      }
    }

    startTransition(async () => {
      const res = await upsertForexTradeAction({
        id: editing?.id,
        tradedAt,
        dataMode,
        session,
        symbol,
        direction,
        riskPct: Number(riskPct),
        slPips: Number(slPips),
        tpPips: Number(tpPips),
        entryTime: entryTime || null,
        lots: lots ? Number(lots) : null,
        entryPrice: entryPrice ? Number(entryPrice) : null,
        exitPrice: exitPrice ? Number(exitPrice) : null,
        status,
        pnlUsd: Number(pnlUsd || 0),
        checklistId: activeChecklist?.id ?? null,
        checkedRules,
        totalRulesCount: currentRules.length,
        psychology,
        chartImageUrl: chartUrl || null,
        notes: notes || null,
        accountIds,
      });

      if (!res.ok) {
        setError(res.message);
        return;
      }
      tradeSavedRef.current = true;
      setStatusMsg(res.message ?? "Trade saved.");
      setTradeConfirmOpen(false);
    });
  };

  const handleDeleteTrade = (id: string) => {
    setError(null);
    startTransition(async () => {
      const res = await deleteForexTradeAction(id);
      if (!res.ok) setError(res.message);
      else {
        setStatusMsg(res.message ?? "Trade deleted.");
        setViewingTrade((current) => (current?.id === id ? null : current));
      }
    });
  };

  const [nowTs] = useState(() => Date.now());

  // Filtered trades
  const filteredTrades = useMemo(() => {
    return trades.filter((t) => {
      if (gradeFilter !== "ALL" && t.grade !== gradeFilter) return false;
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (pairFilter !== "ALL" && t.symbol !== pairFilter) return false;

      if (rangeFilter !== "ALL" && rangeFilter !== "CUSTOM") {
        const cutoff = nowTs - Number(rangeFilter) * 86400_000;
        if (new Date(t.tradedAt).getTime() < cutoff) return false;
      }
      if (rangeFilter === "CUSTOM") {
        const key = t.tradedAt.slice(0, 10);
        if (customFrom && key < customFrom) return false;
        if (customTo && key > customTo) return false;
      }

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${t.symbol} ${t.notes ?? ""} ${t.session} ${t.psychology.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    trades,
    gradeFilter,
    statusFilter,
    pairFilter,
    rangeFilter,
    customFrom,
    customTo,
    search,
    nowTs,
  ]);

  const wonCount = filteredTrades.filter((t) => t.status === "WIN").length;
  const lossCount = filteredTrades.filter((t) => t.status === "LOSS").length;
  const aPlusCount = filteredTrades.filter((t) => t.grade === "A+").length;
  const uniqueLoggedPairs = Array.from(new Set(trades.map((t) => t.symbol))).sort();

  const resetCalculator = () => {
    setCalcBalance("10000");
    setCalcRiskPct("1.0");
    setCalcSlPips("");
    setCalcResult(null);
    setCalcError(null);
  };

  const calculatePositionSize = () => {
    const balance = Number(calcBalance);
    const riskPercent = Number(calcRiskPct);
    const stopLossPips = Number(calcSlPips);
    if (
      !Number.isFinite(balance) ||
      !Number.isFinite(riskPercent) ||
      !Number.isFinite(stopLossPips) ||
      balance <= 0 ||
      riskPercent <= 0 ||
      stopLossPips <= 0
    ) {
      setCalcError("Enter a positive account balance, risk percentage, and stop-loss distance.");
      setCalcResult(null);
      return;
    }

    const riskAmount = (balance * riskPercent) / 100;
    const recommendedLots = riskAmount / (stopLossPips * 10);
    setCalcResult({ riskAmount, stopLoss: stopLossPips, recommendedLots });
    setCalcError(null);
  };

  const addCalculatorPair = () => {
    if (!newCalcPairSymbol.trim()) return;
    setCalcError(null);
    startTransition(async () => {
      const res = await addForexPairAction({ symbol: newCalcPairSymbol });
      if (!res.ok) {
        setCalcError(res.message);
        return;
      }
      setCalcPairs((current) =>
        current.some((pair) => pair.id === res.data.id)
          ? current
          : [...current, res.data]
      );
      setCalcPair(res.data.symbol);
      setNewCalcPairSymbol("");
      setCalcPairFormOpen(false);
    });
  };

  const gradeBadgeCls = (g: string) => {
    if (g === "A+" || g === "A")
      return "border border-emerald-200/90 bg-emerald-100/90 text-emerald-800";
    if (g === "B" || g === "C")
      return "border border-amber-200/90 bg-amber-100/90 text-amber-800";
    return "border border-rose-200/90 bg-rose-100/90 text-rose-800";
  };

  return (
    <div className="space-y-6">
      <header className="pf-card pf-card-hover flex flex-wrap items-center justify-between gap-4 rounded-[1.25rem] border border-[#0f172a]/[0.08] bg-[linear-gradient(115deg,#effcf7_0%,#f5f7ff_52%,#e5f6f0_100%)] px-4 py-3.5 sm:px-5">
        <div>
          <h1 className="pf-text-page font-bold tracking-tight !font-sans !text-[16px] !font-extrabold !leading-[26px] !text-[#0f1728]">
            Trading Journal Archive
          </h1>
          <p className="!font-sans !text-[13px] !font-normal !leading-[21px] !text-[#0f1728]/60">
            Filter, compare, and review your complete execution history.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
          <CalendarDays className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Session date
            </p>
            <p className="text-xs font-semibold">{sessionDateLabel}</p>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setCalcOpen(true)}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold shadow-xs hover:bg-[var(--surface-muted)]"
          >
            <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Calculate</span>
          </button>
          <button
            type="button"
            onClick={openNewTrade}
            className="pf-btn-primary inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>Add Trade</span>
          </button>
      </div>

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

      {/* 4 KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 font-sans text-[16px]">
        <div className="kpi-pastel-blue pf-card-hover rounded-[15px] border border-emerald-200/80 p-4 transition-colors hover:border-emerald-300">
          <div className="flex items-center gap-2 text-[16px] font-bold text-emerald-900">
            <BarChart3 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>Total Trades</span>
          </div>
          <p className="mt-2 font-sans text-[28px] leading-tight font-bold tracking-tight tabular-nums text-[#0f1728]">
            {filteredTrades.length}
          </p>
        </div>
        <div className="kpi-pastel-mint pf-card-hover rounded-[15px] border border-emerald-200/80 p-4 transition-colors hover:border-emerald-300">
          <div className="flex items-center gap-2 text-[16px] font-bold text-emerald-900">
            <TrendingUp className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>Won</span>
          </div>
          <p className="mt-2 font-sans text-[28px] leading-tight font-bold tracking-tight tabular-nums text-emerald-800">
            {wonCount}
          </p>
        </div>
        <div className="kpi-pastel-rose pf-card-hover rounded-[15px] border border-rose-200/80 p-4 transition-colors hover:border-rose-300">
          <div className="flex items-center gap-2 text-[16px] font-bold text-rose-900">
            <TrendingDown className="h-4 w-4 shrink-0 text-rose-700" />
            <span>Loss</span>
          </div>
          <p className="mt-2 font-sans text-[28px] leading-tight font-bold tracking-tight tabular-nums text-rose-800">
            {lossCount}
          </p>
        </div>
        <div className="kpi-pastel-purple pf-card-hover rounded-[15px] border border-emerald-200/80 p-4 transition-colors hover:border-emerald-300">
          <div className="flex items-center gap-2 text-[16px] font-bold text-emerald-900">
            <Award className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>A+ Trades</span>
          </div>
          <p className="mt-2 font-sans text-[28px] leading-tight font-bold tracking-tight tabular-nums text-[#0f1728]">
            {aPlusCount}
          </p>
        </div>
      </section>

      {/* View Switcher & Filters */}
      <section className="kpi-pastel-cyan pf-card pf-card-hover space-y-4 rounded-2xl border border-emerald-200/80 p-5">
        <div className="flex justify-end">
          <div
            role="radiogroup"
            aria-label="Journal view"
            className="inline-flex rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-1 dark:border-emerald-200/80 dark:bg-emerald-50/70"
          >
            {[
              { id: "table", label: "Table", icon: Table2 },
              { id: "gallery", label: "Gallery", icon: LayoutGrid },
              { id: "calendar", label: "Calendar", icon: CalendarDays },
            ].map((v) => {
              const Icon = v.icon;
              const active = view === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setView(v.id as "table" | "gallery" | "calendar")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[var(--surface)] text-[var(--foreground)] shadow-sm"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-600 dark:hover:bg-white/70 dark:hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search by pair or notes"
            placeholder="Search by pair or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pf-input w-full bg-white/90 !pl-10 text-[#0f1728]"
          />
        </div>

        <div className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
          <div className="grid gap-2 sm:grid-cols-3">
            <select
              aria-label="Filter by grade"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="pf-input bg-white/90 text-[#0f1728]"
            >
              <option value="ALL">All Grades</option>
              {["A+", "A", "B", "C", "D", "F"].map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pf-input bg-white/90 text-[#0f1728]"
            >
              <option value="ALL">All Status</option>
              <option value="WIN">WIN</option>
              <option value="LOSS">LOSS</option>
              <option value="BE">BE</option>
              <option value="ACTIVE">Active</option>
            </select>
            <select
              aria-label="Filter by pair"
              value={pairFilter}
              onChange={(e) => setPairFilter(e.target.value)}
              className="pf-input bg-white/90 text-[#0f1728]"
            >
              <option value="ALL">All Pairs</option>
              {uniqueLoggedPairs.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "ALL", label: "All Time" },
              { id: "7", label: "Last 7 days" },
              { id: "14", label: "Last 14 days" },
              { id: "20", label: "Last 20 days" },
              { id: "30", label: "Last 30 days" },
              { id: "CUSTOM", label: "Custom" },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() =>
                  setRangeFilter(
                    r.id as "ALL" | "7" | "14" | "20" | "30" | "CUSTOM"
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${
                  rangeFilter === r.id
                    ? "border-transparent bg-gradient-to-r from-emerald-400 to-emerald-400 text-white shadow-sm"
                    : r.id === "CUSTOM"
                      ? "border-emerald-200/80 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-200/80 dark:bg-emerald-50/80 dark:text-emerald-700"
                      : "border-emerald-200/80 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-200/80 dark:bg-emerald-50/70 dark:text-emerald-700"
                }`}
              >
                {r.id === "CUSTOM" ? (
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                ) : null}
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {rangeFilter === "CUSTOM" ? (
          <div className="flex flex-wrap gap-3 pt-1">
            <input
              type="date"
              aria-label="From date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="pf-input max-w-44 bg-white/90 text-[#0f1728]"
            />
            <input
              type="date"
              aria-label="To date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="pf-input max-w-44 bg-white/90 text-[#0f1728]"
            />
          </div>
        ) : null}
      </section>

      {/* Main View Content */}
      {filteredTrades.length === 0 ? (
        <div className="pf-card rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500/70" />
          <h2 className="pf-text-subtitle mt-3 font-bold">No trades logged yet</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Add your first trade to start your daily journal.
          </p>
        </div>
      ) : view === "table" ? (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="table-wrapper"
        >
          <table className="pf-table">
            <caption id={tableCaptionId} className="visually-hidden">
              Trading journal history
            </caption>
            <thead>
              <tr>
                <th>Trade No</th>
                <th>Date</th>
                <th>Pair/Dir</th>
                <th>Session</th>
                <th>Grade</th>
                <th>Confluences</th>
                <th>Psychology</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTrades.map((t) => (
                <tr
                  key={t.id}
                  tabIndex={0}
                  onClick={(e) => {
                    const target = e.target as HTMLElement | null;
                    if (target?.closest("button, a")) return;
                    openTradeDetailsEdit(t);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      const target = e.target as HTMLElement | null;
                      if (target?.closest("button, a")) return;
                      e.preventDefault();
                      openTradeDetailsEdit(t);
                    }
                  }}
                  className="cursor-pointer transition-colors hover:bg-emerald-50/45 focus-visible:bg-emerald-50/60 focus-visible:outline-none"
                >
                  <th scope="row">
                    <div className="font-bold">#{t.tradeNo}</div>
                  </th>
                  <td data-label="Date" className="text-xs text-[var(--muted)]">
                    {t.tradedAt.slice(0, 10)}
                  </td>
                  <td data-label="Pair/Dir">
                    <span className="font-semibold">{t.symbol}</span>
                    <div
                      className={`text-xs ${
                        t.direction === "BUY"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {t.direction === "BUY" ? "Buy" : "Sell"}
                    </div>
                  </td>
                  <td data-label="Session">{t.session}</td>
                  <td data-label="Grade">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${gradeBadgeCls(
                        t.grade
                      )}`}
                    >
                      {t.grade}
                    </span>
                  </td>
                  <td data-label="Confluences">
                    {(() => {
                      const total = t.checklistId
                        ? checklistRuleCounts.get(t.checklistId) ?? t.checkedRules.length
                        : t.checkedRules.length;
                      return (
                        <div>
                          <div className="flex items-center gap-1" aria-hidden="true">
                            {Array.from(
                              { length: Math.min(total, 6) },
                              (_, index) => (
                                <span
                                  key={index}
                                  className={`h-2 w-2 rounded-full ${
                                    index < t.checkedRules.length
                                      ? "bg-emerald-500"
                                      : "bg-[var(--border)]"
                                  }`}
                                />
                              )
                            )}
                          </div>
                          <span className="text-[11px] text-[var(--muted)]">
                            {t.checkedRules.length}/{total} matched
                          </span>
                        </div>
                      );
                    })()}
                  </td>
                  <td data-label="Psychology">
                    {t.psychology.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {t.psychology.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--muted)]">—</span>
                    )}
                  </td>
                  <td data-label="Status">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                        t.status === "ACTIVE"
                          ? "bg-emerald-500 text-white"
                          : t.status === "WIN"
                            ? "border border-emerald-200/90 bg-emerald-100/90 text-emerald-800"
                            : t.status === "LOSS"
                              ? "border border-rose-200/90 bg-rose-100/90 text-rose-800"
                              : "border border-slate-200/90 bg-slate-200/80 text-slate-800"
                      }`}
                    >
                      {t.status === "ACTIVE"
                        ? "Active"
                        : t.status === "BE"
                          ? "Break Even"
                          : t.status}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setViewingTrade(t);
                        }}
                        aria-label={`View trade #${t.tradeNo}`}
                        className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--border)] px-3 text-xs font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : view === "gallery" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTrades.map((t) => (
            <article
              key={t.id}
              className="pf-card pf-card-hover overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            >
              {t.chartImageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={t.chartImageUrl}
                  alt={`${t.symbol} chart snapshot`}
                  className="h-40 w-full object-cover border-b border-[var(--border)]"
                />
              ) : (
                <div className="flex h-24 items-center justify-between bg-[var(--surface-muted)]/60 px-4 border-b border-[var(--border)]">
                  <span className="font-mono text-lg font-bold">{t.symbol}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${gradeBadgeCls(
                      t.grade
                    )}`}
                  >
                    Grade {t.grade}
                  </span>
                </div>
              )}
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">
                    #{t.tradeNo} · {t.symbol} ({t.direction})
                  </span>
                  <span
                    className={`font-mono text-sm font-bold ${
                      t.pnlUsd >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {formatUsd(t.pnlUsd)}
                  </span>
                </div>
                <p className="text-xs text-[var(--muted)]">
                  {formatDateShort(t.tradedAt)} · {t.session} · {t.status}
                </p>
                {t.psychology.length > 0 ? (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {t.psychology.map((p) => (
                      <span
                        key={p}
                        className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[11px]"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => openEditTrade(t)}
                    className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs font-semibold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTrade(t.id)}
                    className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs font-semibold text-rose-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from(
            filteredTrades.reduce((acc, t) => {
              const key = t.tradedAt.slice(0, 10);
              const list = acc.get(key) ?? [];
              list.push(t);
              acc.set(key, list);
              return acc;
            }, new Map<string, SerializedForexTrade[]>())
          ).map(([dateKey, dayTrades]) => {
            const net = dayTrades.reduce((s, t) => s + t.pnlUsd, 0);
            return (
              <div
                key={dateKey}
                className="pf-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--muted)]">
                    {formatDateShort(`${dateKey}T12:00:00Z`)}
                  </span>
                  <span
                    className={`font-mono text-sm font-bold ${
                      net >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {formatUsd(net)}
                  </span>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs">
                  {dayTrades.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--surface-muted)]/60 px-2.5 py-1.5"
                    >
                      <span>
                        #{t.tradeNo} {t.symbol} ({t.grade})
                      </span>
                      <span className="font-mono font-semibold">
                        {formatUsd(t.pnlUsd)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {/* Position Size / Risk Calculator Modal */}
      <ModalDialog
        open={calcOpen}
        onClose={() => {
          setCalcOpen(false);
          setCalcError(null);
        }}
        title={
          <span className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Calculator className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>Position calculator</span>
          </span>
        }
        subtitle="Plan your risk and position size before adding a trade."
        maxWidthClass="max-w-4xl"
      >
        <div className="mx-auto max-w-3xl space-y-5">
          <section className="rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[var(--surface)] to-[var(--surface-muted)]/60 p-5 sm:p-6">
            <h2 className="mb-4 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Input values
            </h2>
            <div className="grid gap-4 md:grid-cols-[1.1fr_1.2fr_1.2fr]">
              <div>
                <label htmlFor="calc-pair" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Currency pair
                </label>
                <div className="flex gap-1.5">
                  <select
                    id="calc-pair"
                    value={calcPair}
                    onChange={(e) => {
                      setCalcPair(e.target.value);
                      setCalcResult(null);
                    }}
                    className="pf-input min-w-0 flex-1 bg-[var(--surface)]"
                  >
                    {calcPairs.map((pair) => (
                      <option key={pair.id} value={pair.symbol}>
                        {pair.symbol}
                      </option>
                    ))}
                    {calcPairs.length === 0 ? <option value="EURUSD">EURUSD</option> : null}
                  </select>
                  <button
                    type="button"
                    onClick={() => setCalcPairFormOpen((open) => !open)}
                    aria-label={calcPairFormOpen ? "Close add pair" : "Add currency pair"}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-emerald-600 transition-colors hover:bg-emerald-500/10 dark:text-emerald-400"
                  >
                    {calcPairFormOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </button>
                </div>
                {calcPairFormOpen ? (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      aria-label="New currency pair"
                      placeholder="e.g. GBPJPY"
                      value={newCalcPairSymbol}
                      onChange={(e) => setNewCalcPairSymbol(e.target.value.toUpperCase())}
                      className="pf-input min-w-0 flex-1 bg-[var(--surface)]"
                    />
                    <button
                      type="button"
                      disabled={!newCalcPairSymbol.trim() || isPending}
                      onClick={addCalculatorPair}
                      className="pf-btn-primary rounded-lg px-3 text-xs font-semibold disabled:opacity-50"
                    >
                      Add
                    </button>
                  </div>
                ) : null}
              </div>

              <div>
                <label htmlFor="calc-bal" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Account balance (USD)
                </label>
                <input
                  id="calc-bal"
                  type="number"
                  min="0"
                  step="any"
                  value={calcBalance}
                  onChange={(e) => {
                    setCalcBalance(e.target.value);
                    setCalcResult(null);
                  }}
                  className="pf-input bg-[var(--surface)] font-mono"
                />
              </div>

              <div>
                <label htmlFor="calc-risk" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Risk per trade (%)
                </label>
                <div className="flex gap-2">
                  <input
                    id="calc-risk"
                    type="number"
                    min="0"
                    step="0.1"
                    value={calcRiskPct}
                    onChange={(e) => {
                      setCalcRiskPct(e.target.value);
                      setCalcResult(null);
                    }}
                    className="pf-input min-w-0 flex-1 bg-[var(--surface)] font-mono"
                  />
                  <div className="flex flex-col gap-1">
                    {["0.5", "1", "2"].map((risk) => (
                      <button
                        key={risk}
                        type="button"
                        onClick={() => {
                          setCalcRiskPct(risk);
                          setCalcResult(null);
                        }}
                        aria-pressed={calcRiskPct === risk}
                        className={`rounded-md border px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                          calcRiskPct === risk
                            ? "border-emerald-400 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)]"
                        }`}
                      >
                        {risk}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="md:col-span-1">
                <label htmlFor="calc-sl" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Stop-loss (pips)
                </label>
                <input
                  id="calc-sl"
                  type="number"
                  min="0"
                  step="any"
                  placeholder="e.g. 50"
                  value={calcSlPips}
                  onChange={(e) => {
                    setCalcSlPips(e.target.value);
                    setCalcResult(null);
                  }}
                  className="pf-input bg-[var(--surface)] font-mono"
                />
              </div>
            </div>

            {calcError ? (
              <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
                {calcError}
              </p>
            ) : null}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={resetCalculator}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2 text-xs font-semibold transition-colors hover:bg-[var(--border)]/50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
              <button
                type="button"
                onClick={calculatePositionSize}
                className="pf-btn-primary rounded-lg px-5 py-2 text-xs font-semibold"
              >
                Calculate
              </button>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Calculation results
            </h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {[
                {
                  label: "Risk amount (USD)",
                  Icon: Banknote,
                  value: calcResult ? formatUsd(calcResult.riskAmount) : "—",
                  tone: "text-emerald-600 dark:text-emerald-400",
                },
                {
                  label: "Stop loss (pips)",
                  Icon: Ruler,
                  value: calcResult ? String(calcResult.stopLoss) : "—",
                  tone: "text-emerald-600 dark:text-emerald-400",
                },
                {
                  label: "Recommended lots",
                  Icon: Package,
                  value: calcResult ? calcResult.recommendedLots.toFixed(2) : "—",
                  tone: "text-emerald-600 dark:text-emerald-400",
                },
                {
                  label: "Mini lots (0.1)",
                  Icon: Diamond,
                  value: calcResult
                    ? (Math.floor((calcResult.recommendedLots + Number.EPSILON) * 10) / 10).toFixed(1)
                    : "—",
                  tone: "text-orange-500",
                },
                {
                  label: "Micro lots (0.01)",
                  Icon: Diamond,
                  value: calcResult
                    ? (Math.floor((calcResult.recommendedLots + Number.EPSILON) * 100) / 100).toFixed(2)
                    : "—",
                  tone: "text-emerald-500",
                },
              ].map(({ label, Icon, value, tone }) => (
                <div
                  key={label}
                  className={`flex min-h-28 flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/70 p-3 text-center ${
                    label === "Recommended lots" ? "border-emerald-300/70 bg-emerald-500/5 dark:border-emerald-700/60" : ""
                  }`}
                >
                  <Icon className={`mb-2 h-4 w-4 ${tone}`} aria-hidden="true" />
                  <p className={`font-mono text-lg font-bold ${tone}`}>
                    {value}
                  </p>
                  <p className="mt-1 text-[10px] leading-snug text-[var(--muted)]">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <p className="flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-500/5 px-3.5 py-3 text-[10px] leading-relaxed text-[var(--muted)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            Position size is indicative. The calculation assumes a $10 pip value per standard lot; pip values vary by currency pair, account currency, and broker. Verify with your broker before trading.
          </p>
        </div>
      </ModalDialog>

      {/* Add / Edit Trade Modal */}
      <ModalDialog
        open={tradeModalOpen}
        onClose={() => setTradeModalOpen(false)}
        title={
          <span className="text-2xl font-bold leading-8 tracking-tight">
            {editing ? `Edit Trade #${editing.tradeNo}` : "Add Trade"}
          </span>
        }
        maxWidthClass="forex-trade-dialog"
      >
        <form onSubmit={handleTradeSubmit} className="forex-trade-form space-y-5">
          {/* 1. Trade Details */}
          <fieldset className="space-y-3 border-b border-[var(--border)] pb-4">
            <legend>
              Trade Details
            </legend>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--muted)]">
                  TRADE NO
                </label>
                <input
                  type="text"
                  readOnly
                  value={`#${editing ? editing.tradeNo : nextTradeNo}`}
                  className="pf-input mt-1 bg-[var(--surface)] font-mono"
                />
              </div>
              <div>
                <label htmlFor="tr-date" className="block text-[11px] font-semibold text-[var(--muted)]">
                  DATE *
                </label>
                <input
                  id="tr-date"
                  type="date"
                  required
                  value={tradedAt}
                  onChange={(e) => setTradedAt(e.target.value)}
                  className="pf-input mt-1"
                />
              </div>
              <div>
                <label htmlFor="tr-session" className="block text-[11px] font-semibold text-[var(--muted)]">
                  SESSION *
                </label>
                <select
                  id="tr-session"
                  required
                  value={session}
                  onChange={(e) => setSession(e.target.value)}
                  className="pf-input mt-1"
                >
                  <option value="">Select...</option>
                  {FOREX_SESSIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tr-pair" className="block text-[11px] font-semibold text-[var(--muted)]">
                  SYMBOL / PAIR *
                </label>
                <div className="mt-1 flex min-w-0 gap-2">
                  <select
                    id="tr-pair"
                    required
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value)}
                    className="pf-input min-w-0 flex-1 font-semibold"
                  >
                    <option value="">Select...</option>
                    {pairs.map((p) => (
                      <option key={p.id} value={p.symbol}>
                        {p.symbol}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setManagePairsOpen((v) => !v)}
                    aria-label={managePairsOpen ? "Close pair manager" : "Add or manage pairs"}
                    title={managePairsOpen ? "Close pair manager" : "Add or manage pairs"}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-emerald-600 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                  >
                    {managePairsOpen ? (
                      <X className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {managePairsOpen ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 space-y-2.5">
                <p className="text-xs text-[var(--muted)]">
                  Add the symbols you trade. Only your saved pairs appear in the dropdown above.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. XAUUSD, US30, BTCUSD"
                    value={newPairSymbol}
                    onChange={(e) => setNewPairSymbol(e.target.value)}
                    className="pf-input"
                  />
                  <button
                    type="button"
                    disabled={!newPairSymbol.trim() || isPending}
                    onClick={handleAddPair}
                    className="pf-btn-primary rounded-xl px-4 text-xs font-semibold disabled:opacity-50"
                  >
                    + Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {pairs.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold"
                    >
                      {p.symbol}
                      <button
                        type="button"
                        onClick={() => handleDeletePair(p.id)}
                        aria-label={`Remove ${p.symbol}`}
                        className="text-[var(--muted)] hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="tr-dir" className="block text-[11px] font-semibold text-[var(--muted)]">
                  DIRECTION
                </label>
                <select
                  id="tr-dir"
                  required
                  value={direction}
                  onChange={(e) =>
                    setDirection(e.target.value as "BUY" | "SELL" | "")
                  }
                  className="pf-input mt-1"
                >
                  <option value="">Select...</option>
                  <option value="BUY">Buy (Long)</option>
                  <option value="SELL">Sell (Short)</option>
                </select>
              </div>
              <div>
                <label htmlFor="tr-risk" className="block text-[11px] font-semibold text-[var(--muted)]">
                  RISK %
                </label>
                <input
                  id="tr-risk"
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={riskPct}
                  onChange={(e) => setRiskPct(e.target.value)}
                  placeholder="Ex: 1.0"
                  className="pf-input mt-1 font-mono"
                />
              </div>
              <div>
                <label htmlFor="tr-sl" className="block text-[11px] font-semibold text-[var(--muted)]">
                  SL PIPS
                </label>
                <input
                  id="tr-sl"
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={slPips}
                  onChange={(e) => setSlPips(e.target.value)}
                  placeholder="Ex: 15.5"
                  className="pf-input mt-1 font-mono"
                />
              </div>
              <div>
                <label htmlFor="tr-tp" className="block text-[11px] font-semibold text-[var(--muted)]">
                  TP PIPS
                </label>
                <input
                  id="tr-tp"
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={tpPips}
                  onChange={(e) => setTpPips(e.target.value)}
                  placeholder="Ex: 45.0"
                  className="pf-input mt-1 font-mono"
                />
              </div>
            </div>

          </fieldset>

          {/* Execution Optional */}
          <fieldset className="space-y-3">
            <legend>
              Execution (Optional)
            </legend>
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="tr-time" className="block text-[11px] text-[var(--muted)]">
                  ENTRY TIME
                </label>
                <input
                  id="tr-time"
                  type="time"
                  value={entryTime}
                  onChange={(e) => setEntryTime(e.target.value)}
                  className="pf-input mt-1"
                />
              </div>
              <div>
                <label htmlFor="tr-lots" className="block text-[11px] text-[var(--muted)]">
                  LOTS
                </label>
                <input
                  id="tr-lots"
                  type="number"
                  step="0.01"
                  placeholder="Ex: 1.50"
                  value={lots}
                  onChange={(e) => setLots(e.target.value)}
                  className="pf-input mt-1 font-mono"
                />
              </div>
              <div>
                <label htmlFor="tr-entry" className="block text-[11px] text-[var(--muted)]">
                  ENTRY PRICE
                </label>
                <input
                  id="tr-entry"
                  type="number"
                  step="0.00001"
                  placeholder="1.12469"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  className="pf-input mt-1 font-mono"
                />
              </div>
              <div>
                <label htmlFor="tr-exit" className="block text-[11px] text-[var(--muted)]">
                  EXIT PRICE
                </label>
                <input
                  id="tr-exit"
                  type="number"
                  step="0.00001"
                  placeholder="1.12420"
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                  className="pf-input mt-1 font-mono"
                />
              </div>
            </div>
          </fieldset>

          {/* 2. Confirmation Checklist */}
          <div className="pf-card pf-card-hover space-y-4 rounded-[1.5rem] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--foreground)]">
                  Confirmation Checklist
                </h3>
                <span className="text-sm font-bold text-[#12d6a0]">
                  {checkedRules.length}/{currentRules.length}
                </span>
              </div>
              {checkedRules.length > 0 && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ease-out ${
                      currentRules.length > 0 &&
                      checkedRules.length >= currentRules.length
                        ? "bg-[#12d6a0]"
                        : "bg-gradient-to-r from-[#12d6a0] to-[#34d399]"
                    }`}
                    style={{
                      width: `${
                        currentRules.length > 0
                          ? Math.round(
                              (checkedRules.length / currentRules.length) * 100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div>
                <label
                  htmlFor="trade-checklist"
                  className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--muted)]"
                >
                  SELECT CHECKLIST
                </label>
                <select
                  id="trade-checklist"
                  aria-label="Select checklist"
                  value={activeChecklist?.id ?? ""}
                  onChange={(e) => {
                    setChecklistId(e.target.value);
                    setCheckedRules([]);
                  }}
                  className="pf-input"
                >
                  {checklists.map((cl) => (
                    <option key={cl.id} value={cl.id}>
                      {cl.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => setNewChecklistOpen(true)}
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
              >
                + Create Custom Checklist
              </button>
            </div>

            <div className="space-y-1">
              {currentRules.map((rule) => {
                const checked = checkedRules.includes(rule);
                return (
                  <button
                    key={rule}
                    type="button"
                    onClick={() => toggleRule(rule)}
                    aria-pressed={checked}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-[var(--surface-muted)]/55 ${
                      checked
                        ? "text-slate-400"
                        : "text-[var(--foreground)]/85 hover:text-[var(--foreground)]"
                    }`}
                  >
                    <span
                      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
                        checked
                          ? "border border-[#12d6a0] bg-[#12d6a0] text-white shadow-[0_2px_8px_-2px_rgba(18,214,160,0.6)]"
                          : "border-[1.5px] border-slate-300 bg-white"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span className={checked ? "line-through" : undefined}>
                      {rule}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Psychology */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              Psychology (Before Entry)
            </h3>
            <div className="flex flex-wrap gap-2">
              {FOREX_PSYCHOLOGY_TAGS.map((tag) => {
                const active = psychology.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => togglePsych(tag)}
                    aria-pressed={active}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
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

          {/* 4. Proof / Chart Snapshots */}
          <div className="space-y-2">
            <label htmlFor="tr-chart" className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              Proof / Chart Snapshots
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="tr-chart"
                type="url"
                placeholder="Paste a direct image link (https://...)"
                value={chartImageUrl}
                onChange={(e) => {
                  setChartImageUrl(e.target.value);
                  setAppliedChartUrl("");
                  setChartPreviewError(false);
                }}
                className="pf-input"
              />
              <button
                type="button"
                onClick={applyChartImageUrl}
                className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 text-xs font-semibold"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => chartFileInputRef.current?.click()}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 text-xs font-semibold"
              >
                <ImagePlus className="h-4 w-4" />
                Upload image
              </button>
              <input
                ref={chartFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleChartImageChange}
                className="visually-hidden"
                tabIndex={-1}
                aria-label="Upload a chart image"
              />
            </div>
            <p className="text-xs text-[var(--muted)]">
              Upload a JPG, PNG, or WebP (up to 3 MB), or apply a direct image URL.
            </p>
            {appliedChartUrl && !chartPreviewError ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={appliedChartUrl}
                alt="Chart snapshot preview"
                onError={() => setChartPreviewError(true)}
                className="mt-2 max-h-64 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] object-contain"
              />
            ) : null}
            {chartPreviewError ? (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                This link did not load as an image. Use a direct image URL or upload the image from your device.
              </p>
            ) : null}
            {appliedChartUrl ? (
              <button
                type="button"
                onClick={() => {
                  setAppliedChartUrl("");
                  setChartImageUrl("");
                  setChartPreviewError(false);
                }}
                className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
              >
                Remove snapshot
              </button>
            ) : null}
          </div>

          {/* 5. Linked Accounts */}
          <LinkedAccountsPicker
            accounts={accounts}
            selectedIds={accountIds}
            onChange={setAccountIds}
          />

          {/* Notes */}
          <div className="space-y-1">
            <label htmlFor="tr-notes" className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              Notes
            </label>
            <textarea
              id="tr-notes"
              rows={2}
              placeholder="Setup context, execution thoughts, or post-trade review..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="pf-input"
            />
          </div>

          {/* 6. Live Trade Summary */}
          <div className="pf-card pf-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-bold text-[var(--foreground)]">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                Trade Summary
              </span>
              <span className="text-xl font-extrabold leading-none text-rose-600 dark:text-rose-400">
                {liveGrade}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[
                {
                  label: "Direction",
                  value: direction,
                  Icon: TrendingUp,
                  tone: "text-rose-500",
                  card: "border-[var(--border)] bg-[var(--surface)]/40",
                },
                {
                  label: "Session",
                  value: session,
                  Icon: MapPin,
                  tone: "text-pink-500",
                  card: "border-[var(--border)] bg-[var(--surface)]/40",
                },
                {
                  label: "Pair",
                  value: symbol,
                  Icon: Link2,
                  tone: "text-orange-500",
                  card: "border-[var(--border)] bg-[var(--surface)]/40",
                },
                {
                  label: "Total rules",
                  value: currentRules.length,
                  Icon: ListChecks,
                  tone: "text-slate-500",
                  card: "border-[var(--border)] bg-[var(--surface)]/40",
                },
                {
                  label: "Checked",
                  value: checkedRules.length,
                  Icon: CheckCircle2,
                  tone: "text-emerald-600 dark:text-emerald-400",
                  card: "border-emerald-500/30 bg-emerald-500/5",
                },
                {
                  label: "Missing",
                  value: Math.max(0, currentRules.length - checkedRules.length),
                  Icon: X,
                  tone: "text-rose-600 dark:text-rose-400",
                  card: "border-rose-500/30 bg-rose-500/5",
                },
              ].map(({ label, value, Icon, tone, card }) => (
                <div
                  key={label}
                  className={`flex min-h-[50px] items-center gap-2 rounded-xl border px-3 py-2 ${card}`}
                >
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${tone}`} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[9px] font-medium uppercase tracking-wide text-[var(--muted)]">
                      {label}
                    </p>
                    <p className={`truncate text-xs font-semibold ${tone}`}>
                      {value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setTradeModalOpen(false)}
              className="min-h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-muted)]"
            >
              Cancel Trade
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="pf-btn-primary min-h-10 rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-60"
            >
              {isPending ? "Saving..." : editing ? "Save Changes" : "TAKE TRADE"}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={tradeConfirmOpen}
        onClose={closeTradeConfirmation}
        title={
          <span className="flex flex-col items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-8 w-8" />
            </span>
            <span>Confirm Trade Action</span>
          </span>
        }
        subtitle="Review your trade details carefully before committing to the journal."
        maxWidthClass="forex-confirm-dialog"
      >
        <div className="space-y-6">
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          ) : null}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase text-[var(--muted)]">Symbol</p>
                <p className="mt-1.5 font-bold text-[var(--foreground)]">{symbol || "—"}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[var(--muted)]">Direction</p>
                <p className="mt-1.5 font-bold text-emerald-600 dark:text-emerald-400">
                  {direction === "BUY"
                    ? "Buy (Long)"
                    : direction === "SELL"
                      ? "Sell (Short)"
                      : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[var(--muted)]">Risk</p>
                <p className="mt-1.5 font-bold text-[var(--foreground)]">
                  {riskPct ? `${riskPct}%` : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[var(--muted)]">Grade</p>
                <p className="mt-1.5 font-bold text-emerald-600 dark:text-emerald-400">
                  {liveGrade}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
              <div>
                <p className="text-xs font-bold uppercase text-[var(--muted)]">Stop Loss</p>
                <p className="mt-1.5 font-semibold text-rose-600 dark:text-rose-400">
                  {slPips ? `${slPips} pips` : "—"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold uppercase text-[var(--muted)]">Take Profit</p>
                <p className="mt-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                  {tpPips ? `${tpPips} pips` : "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)]">
            <button
              type="button"
              onClick={closeTradeConfirmation}
              disabled={isPending}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-bold text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)] disabled:opacity-60"
            >
              <Pencil className="h-4 w-4" />
              EDIT
            </button>
            <button
              type="button"
              onClick={handleConfirmTrade}
              disabled={isPending}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-5 w-5" />
              {isPending ? "SAVING..." : "YES, CONFIRM TRADE"}
            </button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={viewingTrade !== null}
        onClose={() => setViewingTrade(null)}
        title={
          viewingTrade ? (
            <div className="flex w-full items-center justify-between gap-3">
              <span>{viewingTrade.symbol} Trade</span>
              <span className="shrink-0 text-emerald-600 dark:text-emerald-400">
                {viewingTrade.grade}
              </span>
            </div>
          ) : (
            "Trade details"
          )
        }
        subtitle={
          viewingTrade
            ? `${viewingTrade.tradedAt.slice(0, 10)} · #${viewingTrade.tradeNo}`
            : "Review the saved trade record."
        }
        maxWidthClass="forex-trade-view-dialog"
      >
        {viewingTrade ? (
          <div className="space-y-5">
            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <TrendingUp className="h-3 w-3" />
                {viewingTrade.direction === "BUY" ? "Bullish" : "Bearish"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-300/60 bg-pink-500/10 px-2.5 py-1 text-xs font-medium text-pink-700 dark:text-pink-300">
                <MapPin className="h-3 w-3" />
                {viewingTrade.session}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <Link2 className="h-3 w-3" />
                {viewingTrade.symbol}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                {viewingTrade.status === "ACTIVE"
                  ? "Active"
                  : viewingTrade.status === "BE"
                    ? "Break Even"
                    : viewingTrade.status}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                <Banknote className="h-3 w-3" />
                {formatUsd(viewingTrade.pnlUsd)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <Award className="h-3 w-3" />
                Phase: {viewingAccount?.challengeType || "N/A"}
              </span>
            </div>

            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3">
              <h2 className="mb-2 flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
                <CalendarDays className="h-3.5 w-3.5" />
                Timestamps
              </h2>
              <dl className="grid gap-x-4 gap-y-1.5 text-xs sm:grid-cols-[4rem_1fr]">
                <dt className="text-[var(--muted)]">Date:</dt>
                <dd className="font-medium">{viewingTrade.tradedAt.slice(0, 10)}</dd>
                <dt className="text-[var(--muted)]">Risk:</dt>
                <dd className="font-medium">{viewingTrade.riskPct.toFixed(2)}%</dd>
                {viewingTrade.entryTime ? (
                  <>
                    <dt className="text-[var(--muted)]">Entry:</dt>
                    <dd className="font-medium">{viewingTrade.entryTime}</dd>
                  </>
                ) : null}
              </dl>
            </section>

            <section>
              <h2 className="mb-2 text-sm font-bold text-[var(--foreground)]">
                Trade Checklist Analysis
              </h2>
              <ul className="space-y-1.5">
                {viewingRules.length > 0 ? (
                  viewingRules.map((rule) => {
                    const checked = viewingTrade.checkedRules.includes(rule);
                    return (
                      <li
                        key={rule}
                        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                          checked
                            ? "border-emerald-500/30 bg-emerald-500/10 text-[var(--foreground)]"
                            : "border-[var(--border)] bg-[var(--surface-muted)]/50 text-[var(--muted)]"
                        }`}
                      >
                        <CheckCircle2
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            checked
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-[var(--muted)]"
                          }`}
                        />
                        {rule}
                      </li>
                    );
                  })
                ) : (
                  <li className="rounded-lg border border-dashed border-[var(--border)] px-3 py-3 text-xs text-[var(--muted)]">
                    No checklist rules were recorded for this trade.
                  </li>
                )}
              </ul>
            </section>

            <section>
              <h2 className="mb-2 text-sm font-bold text-[var(--foreground)]">
                Trade Notes &amp; Lessons
              </h2>
              <div className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3 py-2.5 text-xs text-[var(--foreground)]">
                {viewingTrade.notes ? (
                  <p className="whitespace-pre-wrap">{viewingTrade.notes}</p>
                ) : (
                  <p className="italic text-[var(--muted)]">
                    No notes provided for this trade.
                  </p>
                )}
              </div>
            </section>

            {viewingTrade.chartImageUrl ? (
              <a
                href={viewingTrade.chartImageUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 underline dark:text-emerald-400"
              >
                <Eye className="h-3.5 w-3.5" />
                View chart snapshot
              </a>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDeleteTrade(viewingTrade.id)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-600 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                Delete Trade
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openTradeDetailsEdit(viewingTrade)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs font-semibold transition-colors hover:bg-[var(--surface)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setViewingTrade(null)}
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-muted)]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </ModalDialog>

      <ModalDialog
        open={detailsEditingTrade !== null}
        onClose={() => setDetailsEditingTrade(null)}
        title={
          detailsEditingTrade ? (
            <span className="text-[26px] font-extrabold tracking-[-0.03em] text-[#0f1728]">
              {detailsEditingTrade.symbol}
            </span>
          ) : (
            "Edit trade details"
          )
        }
        subtitle={
          detailsEditingTrade
            ? `${detailsEditingTrade.tradedAt.slice(0, 10)} • ${detailsEditingTrade.session}`
            : undefined
        }
        maxWidthClass="forex-trade-edit-details-dialog"
      >
        {detailsEditingTrade ? (
          <div className="space-y-5">
            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {error}
              </div>
            ) : null}

            {/* Pills row */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-bold ${
                  detailsEditingTrade.direction === "BUY"
                    ? "bg-slate-200/75 text-[#0f1728]"
                    : "bg-rose-100/80 text-rose-800"
                }`}
              >
                {detailsEditingTrade.direction === "BUY" ? "↑ Bullish" : "↓ Bearish"}
              </span>
              <span className="inline-flex items-center rounded-full bg-slate-200/75 px-3 py-1 text-[12px] font-bold text-[#0f1728]">
                {detailsEditingTrade.session}
              </span>
              <span className="inline-flex items-center rounded-full bg-[#ccf5e8] px-3 py-1 text-[12px] font-extrabold text-[#0c9c74]">
                {detailsEditingTrade.grade}
              </span>
            </div>

            {/* Trade Outcome */}
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 text-[14.5px] font-bold text-[#0f1728]">
                <Target className="h-[18px] w-[18px] text-rose-500" strokeWidth={2.1} aria-hidden="true" />
                <span>Trade Outcome</span>
              </h2>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    value: "WIN" as const,
                    label: "WIN",
                    icon: TrendingUp,
                    activeClass:
                      "border-[1.5px] border-[#0ec493] bg-[#cdeee5] text-[#0b9e76]",
                  },
                  {
                    value: "LOSS" as const,
                    label: "LOSS",
                    icon: TrendingDown,
                    activeClass:
                      "border-[1.5px] border-rose-500 bg-rose-100/80 text-rose-700",
                  },
                  {
                    value: "BE" as const,
                    label: "BE",
                    icon: CircleDot,
                    activeClass:
                      "border-[1.5px] border-emerald-500 bg-emerald-100/80 text-emerald-700",
                  },
                ].map((outcome) => {
                  const Icon = outcome.icon;
                  const active = detailsStatus === outcome.value;
                  return (
                    <button
                      key={outcome.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDetailsStatus(outcome.value)}
                      className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-[13.5px] font-bold transition-all ${
                        active
                          ? outcome.activeClass
                          : "border-slate-300/85 bg-slate-200/45 text-slate-600 hover:bg-slate-200/80 hover:text-[#0f1728]"
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                      <span>{outcome.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Execution (optional) */}
            <section className="space-y-2.5">
              <h2 className="text-[12.5px] font-semibold text-slate-500">
                Execution (optional)
              </h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <label className="block text-[10.5px] font-bold uppercase tracking-[0.05em] text-slate-500">
                  Entry Time
                  <input
                    type="time"
                    value={detailsEntryTime}
                    onChange={(event) => setDetailsEntryTime(event.target.value)}
                    className="forex-account-input mt-1.5 !min-h-[44px] !rounded-xl !px-3 !text-[13.5px] font-medium normal-case"
                  />
                </label>
                <label className="block text-[10.5px] font-bold uppercase tracking-[0.05em] text-slate-500">
                  Lots
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Ex: 1.50"
                    value={detailsLots}
                    onChange={(event) => setDetailsLots(event.target.value)}
                    className="forex-account-input mt-1.5 !min-h-[44px] !rounded-xl !px-3 !text-[13.5px] font-medium normal-case"
                  />
                </label>
                <label className="block text-[10.5px] font-bold uppercase tracking-[0.05em] text-slate-500">
                  Entry Price
                  <input
                    type="number"
                    step="0.00001"
                    placeholder="Ex: 1.12469"
                    value={detailsEntryPrice}
                    onChange={(event) => setDetailsEntryPrice(event.target.value)}
                    className="forex-account-input mt-1.5 !min-h-[44px] !rounded-xl !px-3 !text-[13.5px] font-medium normal-case"
                  />
                </label>
                <label className="block text-[10.5px] font-bold uppercase tracking-[0.05em] text-slate-500">
                  Exit Price
                  <input
                    type="number"
                    step="0.00001"
                    placeholder="Ex: 1.12420"
                    value={detailsExitPrice}
                    onChange={(event) => setDetailsExitPrice(event.target.value)}
                    className="forex-account-input mt-1.5 !min-h-[44px] !rounded-xl !px-3 !text-[13.5px] font-medium normal-case"
                  />
                </label>
              </div>
            </section>

            {/* After Screenshot (Proof) */}
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 text-[14.5px] font-bold text-[#0f1728]">
                <CloudUpload className="h-[18px] w-[18px] text-[#5b6ef5]" strokeWidth={2} aria-hidden="true" />
                <span>After Screenshot (Proof)</span>
              </h2>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Link2
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="url"
                    placeholder="Paste direct image link (e.g. https://i.imgur.com/abc123.png)"
                    value={detailsChartInput}
                    onChange={(e) => setDetailsChartInput(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300/85 bg-slate-200/50 pl-9 pr-3 text-[13px] text-[#0f1728] placeholder:text-slate-400 focus:border-[#0ec493] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = detailsChartInput.trim();
                    setDetailsChartUrl(trimmed);
                    setDetailsChartPreviewError(false);
                  }}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#00a870] px-4 text-[13.5px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(0,168,112,0.55)] transition-colors hover:bg-[#009362]"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>Apply</span>
                </button>
              </div>
              {detailsChartUrl && !detailsChartPreviewError ? (
                <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={detailsChartUrl}
                    alt="Trade proof screenshot"
                    onError={() => setDetailsChartPreviewError(true)}
                    className="max-h-44 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setDetailsChartUrl("");
                      setDetailsChartInput("");
                      setDetailsChartPreviewError(false);
                    }}
                    aria-label="Remove screenshot"
                    className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-slate-900"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </section>

            {/* Linked Accounts */}
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 text-[14.5px] font-bold text-[#0f1728]">
                <Wallet className="h-[18px] w-[18px] text-[#5b6ef5]" strokeWidth={2} aria-hidden="true" />
                <span>Linked Accounts</span>
              </h2>

              {detailsAccountIds.length > 0 ? (
                <div className="space-y-2">
                  {accounts
                    .filter((account) => detailsAccountIds.includes(account.id))
                    .map((account) => (
                      <div
                        key={account.id}
                        className="flex items-center gap-2.5"
                      >
                        <div className="flex min-h-[46px] flex-1 items-center gap-2 rounded-xl border border-slate-300/85 bg-slate-200/45 px-3.5 text-[13.5px] font-bold text-[#0f1728]">
                          <span className="truncate">{account.name}</span>
                          <span className="shrink-0 rounded-md bg-[#dde2ff] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.04em] text-[#5b6ef5]">
                            {account.status}
                          </span>
                        </div>
                        <input
                          type="number"
                          step="0.01"
                          aria-label={`P&L USD for ${account.name}`}
                          placeholder="0"
                          value={detailsPnlInput}
                          onChange={(e) => setDetailsPnlInput(e.target.value)}
                          className="min-h-[46px] w-[38%] max-w-[190px] rounded-xl border border-slate-300/85 bg-slate-200/45 px-3.5 text-[14px] font-semibold text-[#0f1728] tabular-nums focus:border-[#0ec493] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                        />
                        <button
                          type="button"
                          aria-label={`Unlink ${account.name}`}
                          onClick={() =>
                            setDetailsAccountIds((cur) =>
                              cur.filter((id) => id !== account.id)
                            )
                          }
                          className="inline-flex h-[46px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-rose-100/90 text-rose-500 transition-colors hover:bg-rose-200/90 hover:text-rose-700"
                        >
                          <X className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                </div>
              ) : null}

              {accounts.some((acc) => !detailsAccountIds.includes(acc.id)) ? (
                <LinkedAccountsPicker
                  showHeader={false}
                  accounts={accounts.filter(
                    (acc) => !detailsAccountIds.includes(acc.id)
                  )}
                  selectedIds={[]}
                  onChange={(added) =>
                    setDetailsAccountIds((cur) => [
                      ...cur,
                      ...added.filter((id) => !cur.includes(id)),
                    ])
                  }
                />
              ) : accounts.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No trading accounts in My Portfolio yet.
                </p>
              ) : null}
            </section>

            {/* Trade Notes & Lessons */}
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 text-[14.5px] font-bold text-[#0f1728]">
                <MessageSquare className="h-[18px] w-[18px] text-rose-500" strokeWidth={2} aria-hidden="true" />
                <span>Trade Notes &amp; Lessons</span>
              </h2>
              <textarea
                rows={4}
                value={detailsNotes}
                onChange={(event) => setDetailsNotes(event.target.value)}
                placeholder="Mistake made, lesson learned, market condition, psychology notes..."
                className="min-h-[120px] w-full resize-y rounded-2xl border border-slate-300/85 bg-slate-200/40 p-3.5 text-[13.5px] text-[#0f1728] placeholder:text-slate-400 focus:border-[#0ec493] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
              />
            </section>

            <div className="flex justify-end gap-2.5 border-t border-slate-300/70 pt-4">
              <button
                type="button"
                onClick={() => setDetailsEditingTrade(null)}
                disabled={isPending}
                className="min-h-[44px] rounded-xl border border-rose-400 bg-transparent px-5 py-2 text-[13.5px] font-bold text-rose-500 transition-colors hover:bg-rose-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveTradeDetails}
                disabled={isPending}
                className="min-h-[44px] rounded-xl bg-[#00a870] px-6 py-2 text-[13.5px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(0,168,112,0.65)] transition-colors hover:bg-[#009362] disabled:opacity-60"
              >
                {isPending ? "Saving..." : "Save Details"}
              </button>
            </div>
          </div>
        ) : null}
      </ModalDialog>

      <PhasePassedModal
        candidate={phasePassedQueue[0] ?? null}
        isPending={isPending}
        error={phasePassedError}
        onSelectTarget={handleSelectPhase2Target}
        onSkip={handleSkipPhasePassed}
      />

      <ChecklistSettingsModal
        open={newChecklistOpen}
        onClose={() => setNewChecklistOpen(false)}
        checklists={checklists}
        onChecklistCreated={(newId) => {
          setChecklistId(newId);
          setCheckedRules([]);
          setNewChecklistOpen(false);
        }}
        onChecklistDeleted={(deletedId) => {
          if (checklistId === deletedId) {
            setChecklistId(defaultChecklist?.id ?? "");
            setCheckedRules([]);
          }
        }}
        onSelectChecklist={(id) => {
          setChecklistId(id);
          setCheckedRules([]);
        }}
      />

      {fundedToast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 top-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl border border-[#86e6c3] bg-[#ecfdf5] px-4 py-3.5 shadow-[0_18px_40px_-14px_rgba(12,156,116,0.35)]"
        >
          <button
            type="button"
            onClick={() => setFundedToast(null)}
            aria-label="Dismiss notification"
            className="absolute -left-2 -top-2 inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#a7f3d0] bg-white text-[#0c9c74] shadow-sm transition-colors hover:bg-[#d1fae5]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 fill-[#059669] text-white"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold leading-snug text-[#047857]">
              {fundedToast.title}
            </p>
            <p className="mt-0.5 text-[12.5px] font-semibold text-[#059669]">
              {fundedToast.subtitle}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
