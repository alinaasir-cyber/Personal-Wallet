"use client";

import { useEffect, useId, useRef } from "react";
import { GraduationCap } from "lucide-react";
import { formatUsd } from "@/lib/format";

export interface PhasePassedCandidate {
  accountId: string;
  accountName: string;
  startingBalance: number;
  projectedPnlUsd: number;
  projectedPct: number;
  phase1TargetPct: number;
}

const PHASE_2_TARGET_OPTIONS = [4, 5, 6] as const;

function formatSignedPnl(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = formatUsd(abs).replace(/\.00$/, "");
  return `${amount < 0 ? "-" : "+"}${formatted}`;
}

export function PhasePassedModal({
  candidate,
  isPending,
  error,
  onSelectTarget,
  onSkip,
}: {
  candidate: PhasePassedCandidate | null;
  isPending: boolean;
  error: string | null;
  onSelectTarget: (accountId: string, nextTargetPct: number) => void;
  onSkip: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (candidate && !dialog.open) {
      dialog.showModal();
    } else if (!candidate && dialog.open) {
      dialog.close();
    }
  }, [candidate]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleCancel = (e: Event) => {
      e.preventDefault();
      onSkip();
    };
    dialog.addEventListener("cancel", handleCancel);
    return () => dialog.removeEventListener("cancel", handleCancel);
  }, [onSkip]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="pf-dialog forex-phase-passed-dialog"
    >
      {candidate ? (
        <div className="p-6 sm:p-7">
          {/* Header */}
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#cdeee5] text-[#0c9c74]">
              <GraduationCap className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#0c9c74]">
                Phase 1 Passed 🎉
              </p>
              <h2
                id={titleId}
                className="mt-0.5 truncate text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-[#0f1728]"
              >
                {candidate.accountName}
              </h2>
            </div>
          </div>

          <p className="mt-4 text-[13.5px] leading-relaxed text-slate-600">
            This trade pushes the account past its{" "}
            <span className="font-bold text-[#0f1728]">Phase 1</span> target.
            Choose the{" "}
            <span className="font-bold text-[#0f1728]">Phase 2 target</span> it
            should advance to.
          </p>

          {/* Summary Box */}
          <div className="mt-5 space-y-2.5 rounded-2xl border border-slate-300/80 bg-white/60 px-4 py-3.5 text-[13.5px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Account Size</span>
              <span className="font-extrabold text-[#0f1728] tabular-nums">
                {formatUsd(candidate.startingBalance).replace(/\.00$/, "")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Projected P&amp;L</span>
              <span className="font-extrabold text-[#0c9c74] tabular-nums">
                {formatSignedPnl(candidate.projectedPnlUsd)} (+
                {candidate.projectedPct.toFixed(1)}%)
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Phase 1 Target</span>
              <span className="font-extrabold text-[#0f1728] tabular-nums">
                {candidate.phase1TargetPct}%
              </span>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          ) : null}

          {/* Phase 2 target selector */}
          <div className="mt-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
              Phase 2 Target
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              {PHASE_2_TARGET_OPTIONS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  disabled={isPending}
                  onClick={() => onSelectTarget(candidate.accountId, pct)}
                  className="flex min-h-[66px] items-center justify-center rounded-2xl border border-[#c7dfd7] bg-[#dbeae5] text-[20px] font-extrabold text-[#0f1728] transition-all hover:-translate-y-[1px] hover:border-[#0ec493] hover:bg-[#cdeee5] hover:text-[#0c9c74] hover:shadow-[0_10px_22px_-12px_rgba(14,196,147,0.55)] active:translate-y-0 disabled:opacity-60"
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={isPending}
            onClick={onSkip}
            className="mt-5 w-full text-center text-[13px] font-medium text-slate-500 transition-colors hover:text-[#0f1728] disabled:opacity-60"
          >
            Skip for now (choose later on the Accounts page)
          </button>
        </div>
      ) : null}
    </dialog>
  );
}
