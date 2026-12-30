"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import {
  advanceForexAccountToFundedAction,
  advanceForexAccountToPhase2Action,
  deleteForexAccountAction,
  upsertForexAccountAction,
} from "@/actions/forex/accounts";
import { ForexAccountOverviewModal } from "@/components/forex/ForexAccountOverviewModal";
import {
  PhasePassedModal,
  type PhasePassedCandidate,
} from "@/components/forex/PhasePassedModal";
import { ModalDialog } from "@/components/ui/ModalDialog";
import type {
  SerializedAccountOverviewTrade,
  SerializedForexAccount,
  SerializedForexPayout,
} from "@/lib/forex-queries";
import { formatUsd } from "@/lib/format";

const BALANCE_PRESETS = [5000, 10000, 20000, 50000, 100000, 200000];
const SPLIT_OPTIONS = [75, 80, 85, 90, 95, 100];
const TARGET_OPTIONS = [5, 8, 10];

function formatCompactUsd(amount: number): string {
  if (amount >= 1_000_000) {
    const val = amount / 1_000_000;
    return `$${Number.isInteger(val) ? val : val.toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    const val = amount / 1_000;
    return `$${Number.isInteger(val) ? val : val.toFixed(1)}K`;
  }
  return `$${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

function formatWholeOrCentsUsd(amount: number): string {
  const abs = Math.abs(amount);
  const hasCents = Math.abs(abs - Math.round(abs)) >= 0.005;
  return abs.toLocaleString("en-US", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  });
}

function formatSignedUsd(amount: number): string {
  const sign = amount < 0 ? "-" : "+";
  return `${sign}$${formatWholeOrCentsUsd(amount)}`;
}

function formatPayoutUsd(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${formatWholeOrCentsUsd(amount)}`;
}

function safeExternalUrl(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getStatusBadgeClass(status: string): string {
  if (status === "Breached") {
    return "bg-rose-50 text-rose-700";
  }
  if (status === "Funded" || status === "Passed" || status === "Active") {
    return "bg-[#dff8f0] text-[#0c9c74]";
  }
  if (status === "Inactive") {
    return "bg-slate-100 text-slate-600";
  }
  return "bg-[#e8efff] text-[#5b74e8]";
}

function getAccountMeta(acc: SerializedForexAccount): string {
  const size = formatCompactUsd(acc.startingBalance);
  if (acc.accountType === "PROP_CHALLENGE") {
    if (acc.status === "Funded") return `${size} • Prop Funded`;
    return `${size} • ${acc.challengeType ?? acc.status} • Prop`;
  }
  if (acc.accountType === "TRIAL") {
    return `${size} • Trial`;
  }
  return `${size} • Real Account`;
}

function isChallengeAccount(acc: SerializedForexAccount): boolean {
  if (acc.accountType === "TRIAL") return true;
  if (acc.accountType === "PROP_CHALLENGE" && acc.status !== "Funded") {
    return true;
  }
  return false;
}

export function ForexAccountsClient({
  accounts,
  overviewTrades,
  payouts,
  nowIso,
  sessionDateLabel,
}: {
  accounts: SerializedForexAccount[];
  overviewTrades: SerializedAccountOverviewTrade[];
  payouts: SerializedForexPayout[];
  nowIso: string;
  sessionDateLabel: string;
}) {
  const [hideBalances, setHideBalances] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SerializedForexAccount | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null
  );
  const selectedAccount = selectedAccountId
    ? accounts.find((a) => a.id === selectedAccountId) ?? null
    : null;
  const setSelectedAccount = (acc: SerializedForexAccount | null) =>
    setSelectedAccountId(acc?.id ?? null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-account-menu]")) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenuId(null);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuId]);

  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<
    "REAL" | "PROP_CHALLENGE" | "TRIAL"
  >("REAL");
  const [challengeType, setChallengeType] = useState("Phase 1");
  const [website, setWebsite] = useState("");
  const [splitPercent, setSplitPercent] = useState("");
  const [drawdownAllowedPct, setDrawdownAllowedPct] = useState("");
  const [targetPct, setTargetPct] = useState("");
  const [status, setStatus] = useState("Active");
  const [startingBalance, setStartingBalance] = useState("10000");

  const [error, setError] = useState<string | null>(null);
  const [phase1Notice, setPhase1Notice] = useState<{
    message: string;
    fading: boolean;
  } | null>(null);
  const [fundedToast, setFundedToast] = useState<{
    title: string;
    subtitle: string;
    fading: boolean;
  } | null>(null);
  const [skippedPhaseIds, setSkippedPhaseIds] = useState<string[]>([]);
  const [phasePassedError, setPhasePassedError] = useState<string | null>(null);
  const autoFundedRef = useRef<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();

  const showFundedCelebration = (accountName: string, startingBalance: number) => {
    const resetText = `$${Math.round(startingBalance).toLocaleString("en-US")}`;
    const message = `Update Phase: ${accountName} reached Phase 2 target and moved to Funded. Balance reset to ${resetText}.`;
    const title = `🎉 ${accountName} has transitioned to Funded!`;
    const subtitle = `Balance reset to ${resetText}`;

    setPhase1Notice({ message, fading: false });
    setFundedToast({ title, subtitle, fading: false });

    window.setTimeout(() => {
      setPhase1Notice((cur) => (cur?.message === message ? { ...cur, fading: true } : cur));
      setFundedToast((cur) => (cur?.title === title ? { ...cur, fading: true } : cur));
    }, 7400);
    window.setTimeout(() => {
      setPhase1Notice((cur) => (cur?.message === message ? null : cur));
      setFundedToast((cur) => (cur?.title === title ? null : cur));
    }, 8000);
  };

  const phase1PassedCandidate: PhasePassedCandidate | null = (() => {
    const match = accounts.find((acc) => {
      if (
        acc.accountType !== "PROP_CHALLENGE" ||
        acc.status !== "Phase 1" ||
        !acc.targetPct ||
        acc.targetPct <= 0 ||
        acc.startingBalance <= 0 ||
        skippedPhaseIds.includes(acc.id)
      ) {
        return false;
      }
      const pct = (acc.currentPhasePnlUsd / acc.startingBalance) * 100;
      return pct >= acc.targetPct;
    });
    if (!match || !match.targetPct) return null;
    return {
      accountId: match.id,
      accountName: match.name,
      startingBalance: match.startingBalance,
      projectedPnlUsd: match.currentPhasePnlUsd,
      projectedPct: (match.currentPhasePnlUsd / match.startingBalance) * 100,
      phase1TargetPct: match.targetPct,
    };
  })();

  const showTemporaryPhase1Notice = (
    accountName: string,
    startingBalance: number,
    nextTargetPct: number
  ) => {
    const resetText = `$${Math.round(startingBalance).toLocaleString("en-US")}`;
    const message = `Update Phase: ${accountName} reached Phase 1 target and moved to Phase 2. Balance reset to ${resetText}. New target: ${nextTargetPct}%.`;
    setPhase1Notice({ message, fading: false });
    window.setTimeout(() => {
      setPhase1Notice((cur) => (cur?.message === message ? { ...cur, fading: true } : cur));
    }, 7400);
    window.setTimeout(() => {
      setPhase1Notice((cur) => (cur?.message === message ? null : cur));
    }, 8000);
  };

  const handleSelectPhase2Target = (accountId: string, nextTargetPct: number) => {
    setPhasePassedError(null);
    const targetAcc = accounts.find((a) => a.id === accountId);
    startTransition(async () => {
      const res = await advanceForexAccountToPhase2Action({
        accountId,
        nextTargetPct,
      });
      if (!res.ok) {
        setPhasePassedError(res.message);
        return;
      }
      if (targetAcc) {
        showTemporaryPhase1Notice(
          targetAcc.name,
          targetAcc.startingBalance,
          nextTargetPct
        );
      }
    });
  };

  const handleSkipPhasePassed = () => {
    setPhasePassedError(null);
    if (phase1PassedCandidate) {
      setSkippedPhaseIds((cur) =>
        cur.includes(phase1PassedCandidate.accountId)
          ? cur
          : [...cur, phase1PassedCandidate.accountId]
      );
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    let raw: string | null = null;
    try {
      raw = window.sessionStorage.getItem("pw_phase_notice");
      if (!raw) return;
    } catch {
      return;
    }

    let parsed: {
      kind?: "phase2" | "funded";
      accountName?: string;
      startingBalance?: number;
      nextTargetPct?: number;
      createdAt?: number;
    } | null = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }

    if (
      !parsed?.accountName ||
      typeof parsed.startingBalance !== "number" ||
      typeof parsed.createdAt !== "number" ||
      Date.now() - parsed.createdAt > 10 * 60 * 1000
    ) {
      return;
    }

    const resetText = `$${Math.round(parsed.startingBalance).toLocaleString("en-US")}`;
    const isFunded = parsed.kind === "funded";
    const message = isFunded
      ? `Update Phase: ${parsed.accountName} reached Phase 2 target and moved to Funded. Balance reset to ${resetText}.`
      : `Update Phase: ${parsed.accountName} reached Phase 1 target and moved to Phase 2. Balance reset to ${resetText}. New target: ${parsed.nextTargetPct ?? 5}%.`;
    const toastTitle = `🎉 ${parsed.accountName} has transitioned to Funded!`;
    const toastSubtitle = `Balance reset to ${resetText}`;

    const showTimer = window.setTimeout(() => {
      try {
        window.sessionStorage.removeItem("pw_phase_notice");
      } catch {
        // Ignore storage errors
      }
      setPhase1Notice({ message, fading: false });
      if (isFunded) {
        setFundedToast({ title: toastTitle, subtitle: toastSubtitle, fading: false });
      }
    }, 0);
    const fadeTimer = window.setTimeout(() => {
      setPhase1Notice((cur) => (cur?.message === message ? { ...cur, fading: true } : cur));
      if (isFunded) {
        setFundedToast((cur) => (cur?.title === toastTitle ? { ...cur, fading: true } : cur));
      }
    }, 7400);
    const hideTimer = window.setTimeout(() => {
      setPhase1Notice((cur) => (cur?.message === message ? null : cur));
      if (isFunded) {
        setFundedToast((cur) => (cur?.title === toastTitle ? null : cur));
      }
    }, 8000);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    const readyForFunded = accounts.filter((acc) => {
      if (
        acc.accountType !== "PROP_CHALLENGE" ||
        acc.status !== "Phase 2" ||
        !acc.targetPct ||
        acc.targetPct <= 0 ||
        acc.startingBalance <= 0 ||
        autoFundedRef.current.has(acc.id)
      ) {
        return false;
      }
      return (acc.currentPhasePnlUsd / acc.startingBalance) * 100 >= acc.targetPct;
    });
    if (readyForFunded.length === 0) return;

    for (const acc of readyForFunded) {
      autoFundedRef.current.add(acc.id);
      void advanceForexAccountToFundedAction(acc.id).then((res) => {
        if (res.ok && res.data) {
          showFundedCelebration(res.data.name, res.data.startingBalance);
        } else {
          autoFundedRef.current.delete(acc.id);
        }
      });
    }
  }, [accounts]);

  const mask = (val: string) => (hideBalances ? "••••••" : val);

  const openNew = () => {
    setEditing(null);
    setName("");
    setAccountType("REAL");
    setChallengeType("Phase 1");
    setWebsite("");
    setSplitPercent("");
    setDrawdownAllowedPct("");
    setTargetPct("");
    setStatus("Active");
    setStartingBalance("10000");
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (acc: SerializedForexAccount) => {
    setEditing(acc);
    setName(acc.name);
    setAccountType(acc.accountType);
    setChallengeType(acc.challengeType ?? "Phase 1");
    setWebsite(acc.website ?? "");
    setSplitPercent(acc.splitPercent ? String(acc.splitPercent) : "");
    setDrawdownAllowedPct(
      acc.drawdownAllowedPct !== null ? String(acc.drawdownAllowedPct) : ""
    );
    setTargetPct(acc.targetPct !== null ? String(acc.targetPct) : "");
    setStatus(acc.status);
    setStartingBalance(String(acc.startingBalance));
    setError(null);
    setModalOpen(true);
  };

  const handleTypeChange = (nextType: "REAL" | "PROP_CHALLENGE" | "TRIAL") => {
    setAccountType(nextType);
    if (nextType === "REAL") setStatus("Active");
    else if (nextType === "PROP_CHALLENGE") setStatus("Phase 1");
    else setStatus("Trial (active)");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await upsertForexAccountAction({
        id: editing?.id,
        name,
        accountType,
        challengeType: accountType === "PROP_CHALLENGE" ? challengeType : null,
        website: website || null,
        splitPercent:
          accountType === "TRIAL" || !splitPercent
            ? null
            : Number(splitPercent),
        drawdownAllowedPct:
          accountType === "REAL" || !drawdownAllowedPct
            ? null
            : Number(drawdownAllowedPct),
        targetPct:
          accountType === "REAL" || !targetPct ? null : Number(targetPct),
        status,
        startingBalance: Number(startingBalance),
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setModalOpen(false);
    });
  };

  const handleDelete = (id: string) => {
    setError(null);
    startTransition(async () => {
      const res = await deleteForexAccountAction(id);
      if (!res.ok) setError(res.message);
    });
  };

  return (
    <div className="space-y-6">
      <header className="pf-card pf-card-hover flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-gradient-to-r from-emerald-50/70 via-white to-emerald-50/70 px-4 py-3.5 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 sm:px-5">
        <div>
          <h1 className="pf-text-page font-bold tracking-tight !font-sans !text-[16px] !font-extrabold !leading-[26px] text-[var(--foreground)]">
            Portfolio Accounts
          </h1>
          <p className="!font-sans !text-[13px] !font-normal !leading-[21px] text-[var(--muted)]">
            Monitor account health, targets, and funded progress in one place.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
          <CalendarDays className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          <div>
            <p className="!font-sans !text-[11px] !font-extrabold !leading-[17px] tracking-[0.87px] text-slate-600 dark:text-slate-300/85">
              Session date
            </p>
            <p className="!font-sans !text-[13px] !font-bold !leading-[22px] text-[var(--foreground)]">
              {sessionDateLabel}
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setHideBalances((h) => !h)}
            aria-pressed={hideBalances}
            aria-label={hideBalances ? "Show balances" : "Hide balances"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)] shadow-xs"
          >
            {hideBalances ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={openNew}
            className="pf-btn-primary inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>Add Account</span>
          </button>
      </div>

      {error && !modalOpen ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      ) : null}

      {accounts.length === 0 ? (
        <div className="pf-card pf-card-hover rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-[var(--muted)]">
            <Wallet className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-medium text-[var(--muted)]">
            No accounts yet. Add your first trading account.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {[
            {
              key: "live",
              title: "Live / Funded",
              subtitle: "Active capital, eligible for payouts",
              items: accounts.filter((a) => !isChallengeAccount(a)),
            },
            {
              key: "challenges",
              title: "Challenges",
              subtitle: "Evaluation progress, not withdrawable",
              items: accounts.filter((a) => isChallengeAccount(a)),
            },
          ]
            .filter((group) => group.items.length > 0)
            .map((group) => (
              <section key={group.key} className="space-y-4">
                <div className="flex flex-wrap items-baseline gap-2 px-0.5">
                  <h2 className="text-[17px] font-extrabold tracking-[-0.02em] text-[#0f1728]">
                    {group.title}
                  </h2>
                  <span className="text-[13px] font-medium text-slate-500">
                    · {group.items.length} · {group.subtitle}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(290px,345px))]">
                  {group.items.map((acc) => {
                    const phaseProfitPct =
                      acc.startingBalance > 0
                        ? (acc.currentPhasePnlUsd / acc.startingBalance) * 100
                        : 0;
                    const targetProgress =
                      acc.targetPct && acc.targetPct > 0
                        ? Math.min(100, Math.max(0, (phaseProfitPct / acc.targetPct) * 100))
                        : null;
                    const websiteUrl = safeExternalUrl(acc.website);
                    const pnlPositive = acc.currentPhasePnlUsd >= 0;
                    const menuOpen = openMenuId === acc.id;

                    return (
                      <article
                        key={acc.id}
                        onClick={(e) => {
                          const target = e.target as HTMLElement | null;
                          if (
                            target?.closest("a, button, [data-account-menu]")
                          ) {
                            return;
                          }
                          setSelectedAccount(acc);
                        }}
                        className="relative flex cursor-pointer flex-col justify-between rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_-18px_rgba(15,23,42,0.14)] transition-all hover:-translate-y-[1px] hover:border-[#bceee0] hover:shadow-[0_14px_32px_-18px_rgba(15,23,42,0.2)]"
                      >
                        <div>
                          {/* Header row */}
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#bceee0] bg-[#e3f9f2] text-[#0ec493]">
                                <Wallet className="h-[18px] w-[18px]" strokeWidth={2.1} aria-hidden="true" />
                              </div>
                              <div className="min-w-0">
                                <h3 className="truncate text-[16px] font-extrabold leading-tight tracking-[-0.02em] text-[#0f1728]">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedAccount(acc)}
                                    className="max-w-full truncate text-left transition-colors hover:text-[#0c9c74] focus:outline-none focus-visible:underline"
                                  >
                                    {acc.name}
                                  </button>
                                </h3>
                                {websiteUrl ? (
                                  <a
                                    href={websiteUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-0.5 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#12c998] transition-colors hover:text-[#0ca678]"
                                  >
                                    <span>Visit Website</span>
                                    <ExternalLink className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
                                  </a>
                                ) : (
                                  <p className="mt-0.5 text-[12px] font-medium text-slate-400">
                                    {acc.tradesCount} {acc.tradesCount === 1 ? "trade" : "trades"}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <span
                                className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold leading-none ${getStatusBadgeClass(
                                  acc.status
                                )}`}
                              >
                                {acc.status}
                              </span>
                              <div className="relative" data-account-menu>
                                <button
                                  type="button"
                                  aria-label={`Actions for ${acc.name}`}
                                  aria-haspopup="menu"
                                  aria-expanded={menuOpen}
                                  onClick={() =>
                                    setOpenMenuId((cur) => (cur === acc.id ? null : acc.id))
                                  }
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                                >
                                  <MoreVertical className="h-4 w-4" aria-hidden="true" />
                                </button>
                                {menuOpen ? (
                                  <div
                                    role="menu"
                                    className="absolute right-0 top-8 z-20 min-w-[148px] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.22)]"
                                  >
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        openEdit(acc);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                                    >
                                      <Pencil className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                                      <span>Edit Account</span>
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      disabled={isPending}
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        handleDelete(acc.id);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Delete</span>
                                    </button>
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          {/* Meta line */}
                          <p className="mt-3 text-[12px] font-medium text-slate-400">
                            {getAccountMeta(acc)}
                          </p>

                          {/* Balance & Profit Target */}
                          <div className="mt-3.5 grid grid-cols-2 items-start gap-3">
                            <div>
                              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                                Balance
                              </p>
                              <p className="mt-1 text-[22px] font-extrabold leading-tight tracking-[-0.025em] text-[#0f1728] tabular-nums">
                                {mask(formatUsd(acc.currentEquityUsd))}
                              </p>
                            </div>

                            {targetProgress !== null ? (
                              <div>
                                <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                                  Profit Target ({acc.targetPct}%)
                                </p>
                                <div className="mt-2.5 flex items-center gap-2">
                                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                      className="h-full rounded-full bg-gradient-to-r from-[#12d6a0] to-[#10b981] transition-all"
                                      style={{ width: `${targetProgress}%` }}
                                    />
                                  </div>
                                  <span className="shrink-0 text-[12px] font-semibold text-slate-500 tabular-nums">
                                    {targetProgress.toFixed(0)}%
                                  </span>
                                </div>
                              </div>
                            ) : null}
                          </div>

                          {/* Net P&L, Gross, Profit % */}
                          <div className="mt-4 grid grid-cols-3 gap-2.5">
                            <div>
                              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                                Net P&amp;L
                              </p>
                              <p
                                className={`mt-1 text-[15px] font-bold tabular-nums ${
                                  pnlPositive ? "text-[#12c998]" : "text-rose-600"
                                }`}
                              >
                                {mask(formatSignedUsd(acc.currentPhasePnlUsd))}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                                Gross
                              </p>
                              <p
                                className={`mt-1 text-[15px] font-bold tabular-nums ${
                                  pnlPositive ? "text-[#12c998]" : "text-rose-600"
                                }`}
                              >
                                {mask(formatSignedUsd(acc.currentPhasePnlUsd))}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                                Profit %
                              </p>
                              <p
                                className={`mt-1 text-[15px] font-bold tabular-nums ${
                                  pnlPositive ? "text-[#12c998]" : "text-rose-600"
                                }`}
                              >
                                {phaseProfitPct >= 0 ? "+" : ""}
                                {phaseProfitPct.toFixed(1)}%
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Footer divider & stats */}
                        <div className="mt-4 border-t border-slate-100 pt-3.5">
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                                Total Payouts
                              </p>
                              <p className="mt-1 text-[15px] font-bold text-[#0f1728] tabular-nums">
                                {mask(formatPayoutUsd(acc.paidOutUsd))}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                                Split
                              </p>
                              <p className="mt-1 text-[15px] font-bold text-[#12c998] tabular-nums">
                                {acc.splitPercent ? `${acc.splitPercent}%` : "—"}
                              </p>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
        </div>
      )}

      {/* Temporary Phase 1 Passed Notice (auto-hides shortly after) */}
      {phase1Notice ? (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_8px_28px_-16px_rgba(15,23,42,0.16)] transition-all duration-500 ${
            phase1Notice.fading
              ? "pointer-events-none translate-y-1 opacity-0"
              : "translate-y-0 opacity-100"
          }`}
        >
          <p className="text-[14px] font-bold tracking-[-0.01em] text-[#0f1728]">
            {phase1Notice.message}
          </p>
          <p className="mt-1.5 inline-flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-slate-400">
            <span>Tip: after placing new trades, click</span>
            <span className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-[5px] bg-[#3b82f6] text-white">
              <RefreshCw className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="font-bold text-[#0c9c74]">Check Phase</span>
            <span>again.</span>
          </p>
        </div>
      ) : null}

      {/* Floating Funded Celebration Toast */}
      {fundedToast ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-5 top-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl border border-[#86e6c3] bg-[#ecfdf5] px-4 py-3.5 shadow-[0_18px_40px_-14px_rgba(12,156,116,0.35)] transition-all duration-500 ${
            fundedToast.fading
              ? "pointer-events-none -translate-y-1 opacity-0"
              : "translate-y-0 opacity-100"
          }`}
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

      {/* Phase 1 Passed Alert Modal */}
      <PhasePassedModal
        candidate={
          !modalOpen && !selectedAccount ? phase1PassedCandidate : null
        }
        isPending={isPending}
        error={phasePassedError}
        onSelectTarget={handleSelectPhase2Target}
        onSkip={handleSkipPhasePassed}
      />

      {/* Account Overview Modal */}
      <ForexAccountOverviewModal
        account={selectedAccount}
        trades={overviewTrades}
        payouts={payouts}
        nowIso={nowIso}
        hideBalances={hideBalances}
        onClose={() => setSelectedAccount(null)}
      />

      {/* New / Edit Trading Account Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => {
          setError(null);
          setModalOpen(false);
        }}
        maxWidthClass="forex-account-dialog"
        title={
          <span className="inline-flex items-center gap-2.5">
            <Wallet className="h-5 w-5 text-[#12d6a0]" strokeWidth={2.2} aria-hidden="true" />
            <span>{editing ? "Edit Trading Account" : "New Trading Account"}</span>
          </span>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
            >
              {error}
            </div>
          ) : null}

          <div className="space-y-2">
            <label
              htmlFor="acc-name"
              className="block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
            >
              Account Name
            </label>
            <input
              id="acc-name"
              type="text"
              required
              placeholder="e.g. FTMO 100K Challenge"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="forex-account-input"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
              Account Type
            </span>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {[
                {
                  id: "REAL" as const,
                  title: "Real Account",
                  desc: "Trade with your own capital.",
                  Icon: Wallet,
                },
                {
                  id: "PROP_CHALLENGE" as const,
                  title: "Prop Challenge",
                  desc: "Evaluation phases leading to funded.",
                  Icon: Shield,
                },
                {
                  id: "TRIAL" as const,
                  title: "Trial",
                  desc: "One phase. Passed when you reach the target.",
                  Icon: FlaskConical,
                },
              ].map((opt) => {
                const active = accountType === opt.id;
                const Icon = opt.Icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleTypeChange(opt.id)}
                    aria-pressed={active}
                    className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                      active
                        ? "border-[1.5px] border-[#12d6a0] bg-[#d6f5ec]/80 shadow-[0_6px_16px_-10px_rgba(18,214,160,0.45)]"
                        : "border-slate-200/90 bg-white/85 hover:border-slate-300 hover:bg-white"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <Icon
                        className={`h-4 w-4 ${active ? "text-[#12d6a0]" : "text-slate-500"}`}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          active
                            ? "border-[#12d6a0] bg-[#12d6a0] text-white"
                            : "border-slate-200 bg-transparent"
                        }`}
                        aria-hidden="true"
                      >
                        {active ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                      </span>
                    </div>
                    <p className="mt-3 text-[13px] font-bold leading-snug text-[#0f1728]">
                      {opt.title}
                    </p>
                    <p className="mt-1 text-[11.5px] leading-[1.4] text-slate-500">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {accountType === "TRIAL" ? (
            <p className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 px-3.5 py-2.5 text-xs text-emerald-900">
              One phase only. Trial results stay in Challenges and do not count toward Live/Funded results.
            </p>
          ) : null}

          <div className="grid gap-3.5 sm:grid-cols-2">
            {accountType === "PROP_CHALLENGE" ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="acc-challenge"
                  className="block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
                >
                  Challenge Type
                </label>
                <select
                  id="acc-challenge"
                  value={challengeType}
                  onChange={(e) => setChallengeType(e.target.value)}
                  className="forex-account-input"
                >
                  <option value="Phase 1">Phase 1</option>
                  <option value="Phase 2">Phase 2</option>
                  <option value="Funded">Funded</option>
                </select>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label
                htmlFor="acc-website"
                className="block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
              >
                Website
              </label>
              <input
                id="acc-website"
                type="text"
                placeholder="e.g. ftmo.com"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="forex-account-input"
              />
            </div>

            {accountType !== "TRIAL" ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="acc-split"
                  className="block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
                >
                  Split (%)
                </label>
                <select
                  id="acc-split"
                  value={splitPercent}
                  onChange={(e) => setSplitPercent(e.target.value)}
                  className="forex-account-input"
                >
                  <option value="">Select Split...</option>
                  {SPLIT_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}%
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {accountType !== "REAL" ? (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor="acc-dd"
                    className="block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
                  >
                    Drawdown Allowed (%)
                  </label>
                  <input
                    id="acc-dd"
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="100"
                    placeholder="e.g. 4 or 10"
                    value={drawdownAllowedPct}
                    onChange={(e) => setDrawdownAllowedPct(e.target.value)}
                    className="forex-account-input font-mono"
                  />
                  {(() => {
                    const dd = Number(drawdownAllowedPct);
                    const bal = Number(startingBalance);
                    if (drawdownAllowedPct && Number.isFinite(dd) && dd > 100) {
                      return (
                        <p className="text-[11px] font-medium text-rose-700">
                          Enter a percentage (0.1%–100%), not a dollar amount.
                          {bal > 0 && dd <= bal
                            ? ` For $${dd.toLocaleString()}, enter ${((dd / bal) * 100).toFixed(1).replace(/\.0$/, "")}%.`
                            : ""}
                        </p>
                      );
                    }
                    if (drawdownAllowedPct && Number.isFinite(dd) && dd > 0 && Number.isFinite(bal) && bal > 0) {
                      return (
                        <p className="text-[11px] text-slate-500">
                          {dd}% ={" "}
                          <span className="font-mono font-semibold text-[#0f1728]">
                            {formatUsd((bal * dd) / 100)}
                          </span>{" "}
                          max drawdown
                        </p>
                      );
                    }
                    return (
                      <p className="text-[11px] text-slate-500">
                        Percentage of starting balance (e.g. 4% or 10%).
                      </p>
                    );
                  })()}
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="acc-target"
                    className="block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
                  >
                    Target (%)
                  </label>
                  <select
                    id="acc-target"
                    value={targetPct}
                    onChange={(e) => setTargetPct(e.target.value)}
                    className="forex-account-input"
                  >
                    <option value="">Select Target...</option>
                    {TARGET_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}%
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : null}

            {accountType !== "REAL" || editing ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="acc-status"
                  className="block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
                >
                  Status
                </label>
                <select
                  id="acc-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="forex-account-input"
                >
                  {accountType === "REAL" ? (
                    <>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </>
                  ) : accountType === "PROP_CHALLENGE" ? (
                    <>
                      <option value="Phase 1">Phase 1</option>
                      <option value="Phase 2">Phase 2</option>
                      <option value="Funded">Funded</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Breached">Breached</option>
                    </>
                  ) : (
                    <>
                      <option value="Trial (active)">Trial (active)</option>
                      <option value="Passed">Passed</option>
                      <option value="Breached">Breached</option>
                    </>
                  )}
                </select>
              </div>
            ) : null}
          </div>

          <div className="space-y-2.5">
            <label
              htmlFor="acc-balance"
              className="block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500"
            >
              Starting Balance
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {BALANCE_PRESETS.map((amt) => {
                const active = Number(startingBalance) === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setStartingBalance(String(amt))}
                    aria-pressed={active}
                    className={`rounded-xl border px-3 py-2.5 text-[13px] font-bold transition-all ${
                      active
                        ? "border-[1.5px] border-[#12d6a0] bg-[#d6f5ec]/85 text-[#0ea87d]"
                        : "border-slate-200/90 bg-slate-200/55 text-slate-500 hover:bg-slate-200/90 hover:text-slate-700"
                    }`}
                  >
                    ${amt.toLocaleString()}
                  </button>
                );
              })}
            </div>
            <input
              id="acc-balance"
              type="number"
              min="1"
              step="1"
              required
              value={startingBalance}
              onChange={(e) => setStartingBalance(e.target.value)}
              className="forex-account-input"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-5 py-3 text-[15px] font-bold text-white shadow-[0_12px_28px_-8px_rgba(16,185,129,0.55)] transition-all hover:brightness-[1.03] hover:-translate-y-[1px] active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {isPending ? (
              "Saving..."
            ) : editing ? (
              "Save Account"
            ) : (
              <>
                <Plus className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                <span>Create Account</span>
              </>
            )}
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
