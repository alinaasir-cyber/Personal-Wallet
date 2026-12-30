"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Wallet, X } from "lucide-react";
import type { SerializedForexAccount } from "@/lib/forex-queries";

export function LinkedAccountsPicker({
  accounts,
  selectedIds,
  onChange,
  showHeader = true,
}: {
  accounts: SerializedForexAccount[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  showHeader?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const selectedAccounts = accounts.filter((acc) => selectedIds.includes(acc.id));
  const availableAccounts = accounts.filter((acc) => !selectedIds.includes(acc.id));

  const addAccount = (id: string) => {
    if (!selectedIds.includes(id)) {
      onChange([...selectedIds, id]);
    }
    setOpen(false);
  };

  const removeAccount = (id: string) => {
    onChange(selectedIds.filter((cur) => cur !== id));
  };

  return (
    <div className="space-y-2.5" ref={containerRef}>
      {showHeader ? (
        <h3 className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.01em] text-[#0f1728]">
          <Wallet className="h-[18px] w-[18px] text-[#5b6ef5]" strokeWidth={2} aria-hidden="true" />
          <span>Linked Accounts</span>
        </h3>
      ) : null}

      {selectedAccounts.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {selectedAccounts.map((acc) => (
            <span
              key={acc.id}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d5f5e9] bg-[#eef0ff] px-3 py-1.5 text-[13px] font-semibold text-[#4353d8]"
            >
              <Wallet className="h-3.5 w-3.5 shrink-0 text-[#5b6ef5]" aria-hidden="true" />
              <span>
                {acc.name} — {acc.status}
              </span>
              <button
                type="button"
                onClick={() => removeAccount(acc.id)}
                aria-label={`Remove ${acc.name}`}
                className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-[#5b6ef5] transition-colors hover:bg-[#dce0fb] hover:text-[#2f3ec7]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="listbox"
          className="flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-dashed border-[#6978f7] bg-[#f4f5ff]/55 px-4 py-3 text-left text-[14px] font-semibold text-[#5b6ef5] transition-all hover:border-[#4b5ee8] hover:bg-[#eef0ff]/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6ef5]/30"
        >
          <span>+ Add an Account</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#5b6ef5] transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {open ? (
          <div
            role="listbox"
            aria-label="Available trading accounts"
            className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-60 overflow-y-auto rounded-2xl border border-[#dce0fb] bg-white p-1.5 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.18)]"
          >
            <div className="rounded-xl px-3 py-2 text-[13.5px] font-medium text-slate-400">
              + Add an Account
            </div>

            {accounts.length === 0 ? (
              <div className="px-3 py-2.5 text-[13px] text-slate-500">
                No accounts in My Portfolio yet.{" "}
                <Link
                  href="/forex/accounts"
                  className="font-semibold text-[#5b6ef5] underline hover:text-[#4353d8]"
                >
                  Add an account →
                </Link>
              </div>
            ) : availableAccounts.length === 0 ? (
              <div className="px-3 py-2.5 text-[13px] text-slate-400">
                All portfolio accounts are already linked.
              </div>
            ) : (
              availableAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => addAccount(acc.id)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[14px] font-medium text-[#5b6ef5] transition-colors hover:bg-[#f1f3ff] hover:text-[#3d4ee0]"
                >
                  <span>
                    {acc.name} — {acc.status}
                  </span>
                </button>
              ))
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
