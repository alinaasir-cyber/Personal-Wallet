"use client";

import { useId, useMemo, useState, useTransition } from "react";
import { Check, Download, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  deleteForexPayoutAction,
  upsertForexPayoutAction,
} from "@/actions/forex/payouts";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { FOREX_PAYMENT_METHODS } from "@/lib/forex-defaults";
import {
  SerializedForexAccount,
  SerializedForexPayout,
} from "@/lib/forex-queries";
import { formatDateShort, formatUsd, toDateInputValue } from "@/lib/format";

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

function inferPropFirmClient(website: string | null, name: string): string {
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
  return name.split(/\s+/)[0] || "Prop Firm";
}

export function ForexPayoutJournalClient({
  payouts,
  accounts,
}: {
  payouts: SerializedForexPayout[];
  accounts: SerializedForexAccount[];
}) {
  const captionId = useId();
  const [search, setSearch] = useState("");
  const [firmFilter, setFirmFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SerializedForexPayout | null>(null);

  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [propFirm, setPropFirm] = useState("");
  const [payoutAmount, setPayoutAmount] = useState("");
  const [requestDate, setRequestDate] = useState(toDateInputValue());
  const [payoutDate, setPayoutDate] = useState(toDateInputValue());
  const [status, setStatus] = useState<
    "PENDING" | "APPROVED" | "PAID" | "DENIED"
  >("PENDING");
  const [paymentMethod, setPaymentMethod] = useState<string>("Crypto");
  const [notes, setNotes] = useState("");
  const [syncToIncome, setSyncToIncome] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedAcc = accounts.find((a) => a.id === accountId) ?? null;
  const derivedSplit = selectedAcc?.splitPercent ?? 100;
  const derivedTraderShare =
    Number(payoutAmount || 0) > 0
      ? (Number(payoutAmount) * derivedSplit) / 100
      : 0;

  const openNew = () => {
    setEditing(null);
    setAccountId("");
    setPropFirm("");
    setPayoutAmount("");
    setRequestDate(toDateInputValue());
    setPayoutDate(toDateInputValue());
    setStatus("PENDING");
    setPaymentMethod("Crypto");
    setNotes("");
    setSyncToIncome(true);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (p: SerializedForexPayout) => {
    setEditing(p);
    setAccountId(p.accountId);
    setPropFirm(p.propFirm);
    setPayoutAmount(String(p.payoutAmount));
    setRequestDate(toDateInputValue(p.requestDate));
    setPayoutDate(toDateInputValue(p.payoutDate));
    setStatus(p.status);
    setPaymentMethod(p.paymentMethod);
    setNotes(p.notes ?? "");
    setSyncToIncome(Boolean(p.transactionId) || p.status !== "PAID");
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    startTransition(async () => {
      const res = await upsertForexPayoutAction({
        id: editing?.id,
        accountId,
        propFirm: propFirm.trim() || null,
        payoutAmount: Number(payoutAmount),
        requestDate,
        payoutDate,
        status,
        paymentMethod,
        notes: notes || null,
        syncToIncome,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setStatusMsg(res.message ?? "Payout saved.");
      setModalOpen(false);
    });
  };

  const handleDelete = (id: string) => {
    setError(null);
    startTransition(async () => {
      const res = await deleteForexPayoutAction(id);
      if (!res.ok) setError(res.message);
      else setStatusMsg("Payout deleted.");
    });
  };

  const uniqueFirms = Array.from(new Set(payouts.map((p) => p.propFirm))).sort();
  const uniqueMonths = Array.from(
    new Set(payouts.map((p) => p.payoutDate.slice(0, 7)))
  ).sort((a, b) => b.localeCompare(a));

  const filtered = useMemo(() => {
    return payouts.filter((p) => {
      if (firmFilter !== "ALL" && p.propFirm !== firmFilter) return false;
      if (monthFilter !== "ALL" && !p.payoutDate.startsWith(monthFilter))
        return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${p.propFirm} ${p.accountName} ${p.paymentMethod} ${p.notes ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payouts, firmFilter, monthFilter, search]);

  const exportCsv = () => {
    const header = [
      "Date",
      "Prop Firm",
      "Account",
      "Size",
      "Amount",
      "Split",
      "Payout",
      "Status",
      "Method",
    ];
    const rows = filtered.map((p) => [
      p.payoutDate.slice(0, 10),
      p.propFirm,
      p.accountName,
      p.accountSize,
      p.payoutAmount,
      `${p.splitPercent}%`,
      p.traderShare,
      p.status,
      p.paymentMethod,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payout-journal-${toDateInputValue()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="pf-text-page font-bold tracking-tight">Payout Journal</h1>
          <p className="text-sm text-[var(--muted)]">
            Review every payout request with cleaner status visibility.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold shadow-xs hover:bg-[var(--surface-muted)] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={openNew}
            className="pf-btn-primary inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>Add Payout</span>
          </button>
        </div>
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

      {/* Search & Filters */}
      <section className="pf-card grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-4">
        <input
          type="search"
          aria-label="Search firm or account"
          placeholder="Search firm or account..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pf-input sm:col-span-2"
        />
        <select
          aria-label="Filter by firm"
          value={firmFilter}
          onChange={(e) => setFirmFilter(e.target.value)}
          className="pf-input"
        >
          <option value="ALL">All Firms</option>
          {uniqueFirms.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="pf-input"
        >
          <option value="ALL">All Months</option>
          {uniqueMonths.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </section>

      {/* 9-Column Table */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="table-wrapper"
      >
        <table className="pf-table">
          <caption id={captionId} className="visually-hidden">
            Payout journal requests
          </caption>
          <thead>
            <tr>
              <th>Date</th>
              <th>Prop Firm</th>
              <th>Account</th>
              <th>Size</th>
              <th>Amount</th>
              <th>Split</th>
              <th>Payout</th>
              <th>Status</th>
              <th>Method</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-10 text-center text-sm text-[var(--muted)]">
                  No payouts found.
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.id}>
                  <td data-label="Date">{formatDateShort(p.payoutDate)}</td>
                  <th scope="row">{p.propFirm}</th>
                  <td data-label="Account">{p.accountName}</td>
                  <td data-label="Size" className="font-mono">
                    {formatUsd(p.accountSize)}
                  </td>
                  <td data-label="Amount" className="font-mono">
                    {formatUsd(p.payoutAmount)}
                  </td>
                  <td data-label="Split" className="font-mono">
                    {p.splitPercent}%
                  </td>
                  <td data-label="Payout" className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {formatUsd(p.traderShare)}
                  </td>
                  <td data-label="Status">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.status === "PAID"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : p.status === "APPROVED"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : p.status === "DENIED"
                              ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td data-label="Method">{p.paymentMethod}</td>
                  <td data-label="Actions">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label="Edit payout"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        aria-label="Delete payout"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Payout Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => {
          setError(null);
          setModalOpen(false);
        }}
        maxWidthClass="forex-payout-dialog"
        title={editing ? "Edit Payout" : "Add Payout"}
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

          <fieldset className="space-y-4">
            <legend className="text-[13.5px] font-bold text-[#0ec493]">
              Payout Details
            </legend>

            {/* Row 1: 4 columns */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="po-acc"
                  className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500"
                >
                  Select Account *
                </label>
                <select
                  id="po-acc"
                  required
                  value={accountId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setAccountId(nextId);
                    const acc = accounts.find((a) => a.id === nextId);
                    setPropFirm(
                      acc ? inferPropFirmClient(acc.website, acc.name) : ""
                    );
                  }}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13.5px] font-medium text-[#0f1728] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                >
                  <option value="">Select...</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatUsd(a.startingBalance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="po-firm"
                  className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500"
                >
                  Prop Firm
                </label>
                <input
                  id="po-firm"
                  type="text"
                  placeholder="e.g. Funding Pips"
                  value={propFirm}
                  onChange={(e) => setPropFirm(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13.5px] font-medium text-[#0f1728] placeholder:text-slate-400 focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500">
                  Account Name
                </label>
                <input
                  type="text"
                  readOnly
                  value={selectedAcc?.name ?? ""}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/60 bg-[#f2f4f6] px-3 text-[13.5px] font-medium text-[#0f1728] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500">
                  Account Size
                </label>
                <input
                  type="text"
                  readOnly
                  value={selectedAcc ? formatUsd(selectedAcc.startingBalance) : ""}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/60 bg-[#f2f4f6] px-3 text-[13.5px] font-medium text-[#0f1728] tabular-nums focus:outline-none"
                />
              </div>
            </div>

            {/* Row 2: 3 columns */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500">
                  Available Profit *
                </label>
                <input
                  type="text"
                  readOnly
                  value={selectedAcc ? formatUsd(selectedAcc.availableProfitUsd) : "$0.00"}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/60 bg-[#f2f4f6] px-3 text-[13.5px] font-bold text-[#0ec493] tabular-nums focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="po-amt"
                  className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500"
                >
                  Payout Amount *
                </label>
                <input
                  id="po-amt"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13.5px] font-medium text-[#0f1728] tabular-nums focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500">
                  Trader Share
                </label>
                <input
                  type="text"
                  readOnly
                  value={formatUsd(derivedTraderShare)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/60 bg-[#f2f4f6] px-3 text-[13.5px] font-bold text-[#0f1728] tabular-nums focus:outline-none"
                />
              </div>
            </div>

            {/* Row 3: 4 columns */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="po-req"
                  className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500"
                >
                  Request Date
                </label>
                <input
                  id="po-req"
                  type="date"
                  required
                  value={requestDate}
                  onChange={(e) => setRequestDate(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13px] font-medium text-[#0f1728] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="po-date"
                  className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500"
                >
                  Payout Date
                </label>
                <input
                  id="po-date"
                  type="date"
                  required
                  value={payoutDate}
                  onChange={(e) => setPayoutDate(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13px] font-medium text-[#0f1728] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="po-status"
                  className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500"
                >
                  Status
                </label>
                <select
                  id="po-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value as "PENDING" | "APPROVED" | "PAID" | "DENIED"
                    )
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13.5px] font-medium text-[#0f1728] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                >
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="PAID">Paid</option>
                  <option value="DENIED">Denied</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="po-method"
                  className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500"
                >
                  Payment Method
                </label>
                <select
                  id="po-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[13.5px] font-medium text-[#0f1728] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                >
                  {FOREX_PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          {/* Additional Info */}
          <fieldset className="space-y-3 pt-1">
            <legend className="text-[13.5px] font-bold text-[#0f1728]">
              Additional Info
            </legend>
            <div>
              <label
                htmlFor="po-notes"
                className="block text-[10.5px] font-bold uppercase tracking-[0.04em] text-slate-500"
              >
                Notes
              </label>
              <textarea
                id="po-notes"
                rows={3}
                placeholder="Optional notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1.5 min-h-[96px] w-full resize-none rounded-2xl border border-slate-200/80 bg-white p-3.5 text-[13.5px] text-[#0f1728] placeholder:text-slate-400 focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-slate-500">
              <input
                type="checkbox"
                checked={syncToIncome}
                onChange={(e) => setSyncToIncome(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 accent-[#00a870]"
              />
              <span>
                Also record in Personal Wallet <strong className="text-slate-700">Income → Forex Payouts</strong> when status is Paid
              </span>
            </label>
          </fieldset>

          {/* Footer Action Box */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-300/75 bg-white/25 p-3.5 sm:grid-cols-2">
            <button
              type="submit"
              disabled={isPending || accounts.length === 0 || !accountId}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#00a870] px-5 text-[13.5px] font-extrabold uppercase tracking-[0.03em] text-white shadow-[0_8px_20px_-8px_rgba(0,168,112,0.7)] transition-all hover:bg-[#009362] disabled:opacity-50"
            >
              <Check className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
              <span>{isPending ? "Saving..." : "Save Payout"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setModalOpen(false);
              }}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-rose-400 bg-transparent px-5 text-[13.5px] font-extrabold uppercase tracking-[0.03em] text-rose-500 transition-colors hover:bg-rose-50"
            >
              <X className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
              <span>Cancel</span>
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
