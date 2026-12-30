"use client";

import { useId, useState, useTransition } from "react";
import { Pencil, Plus, RefreshCw, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import {
  createCryptoTradeAction,
  deleteCryptoTradeAction,
  refreshCryptoPricesAction,
  setManualCryptoPriceAction,
} from "@/actions/crypto";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { PortfolioPosition } from "@/lib/crypto";
import { POPULAR_COINS } from "@/lib/default-categories";
import {
  formatCryptoPrice,
  formatCryptoQty,
  formatDateShort,
  formatPercent,
  formatUsd,
  toDateInputValue,
} from "@/lib/format";

export interface CryptoTradeRow {
  id: string;
  coinId: string;
  coinSymbol: string;
  coinName: string;
  side: "BUY" | "SELL";
  quantity: number;
  entryPriceUsd: number;
  totalUsd: number;
  occurredAt: string;
  notes: string | null;
}

interface CryptoPortfolioClientProps {
  positions: PortfolioPosition[];
  trades: CryptoTradeRow[];
}

export function CryptoPortfolioClient({
  positions,
  trades,
}: CryptoPortfolioClientProps) {
  const holdingsCaptionId = useId();
  const tradesCaptionId = useId();

  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [priceModalCoin, setPriceModalCoin] = useState<PortfolioPosition | null>(
    null
  );
  const [manualPrice, setManualPrice] = useState("");

  // Trade form state
  const [coinPreset, setCoinPreset] = useState("bitcoin");
  const [coinId, setCoinId] = useState("bitcoin");
  const [coinSymbol, setCoinSymbol] = useState("BTC");
  const [coinName, setCoinName] = useState("Bitcoin");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [quantity, setQuantity] = useState("");
  const [entryPriceUsd, setEntryPriceUsd] = useState("");
  const [occurredAt, setOccurredAt] = useState(toDateInputValue());
  const [notes, setNotes] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handlePresetChange = (value: string) => {
    setCoinPreset(value);
    if (value === "custom") {
      setCoinId("");
      setCoinSymbol("");
      setCoinName("");
      return;
    }
    const found = POPULAR_COINS.find((c) => c.id === value);
    if (found) {
      setCoinId(found.id);
      setCoinSymbol(found.symbol);
      setCoinName(found.name);
    }
  };

  const handleTradeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    startTransition(async () => {
      const res = await createCryptoTradeAction({
        coinId,
        coinSymbol,
        coinName,
        side,
        quantity: Number(quantity),
        entryPriceUsd: Number(entryPriceUsd),
        occurredAt,
        notes: notes || null,
      });

      if (!res.ok) {
        setError(res.message);
        return;
      }

      setStatusMsg(res.message ?? "Trade recorded.");
      setTradeModalOpen(false);
      setQuantity("");
      setEntryPriceUsd("");
      setNotes("");
    });
  };

  const handleRefresh = () => {
    setError(null);
    setStatusMsg(null);
    startTransition(async () => {
      const res = await refreshCryptoPricesAction();
      if (!res.ok) setError(res.message);
      else setStatusMsg(res.message ?? "Prices refreshed.");
    });
  };

  const handleManualPriceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!priceModalCoin) return;
    setError(null);
    startTransition(async () => {
      const res = await setManualCryptoPriceAction({
        coinId: priceModalCoin.coinId,
        coinSymbol: priceModalCoin.coinSymbol,
        priceUsd: Number(manualPrice),
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setPriceModalCoin(null);
      setManualPrice("");
      setStatusMsg(res.message ?? "Price updated.");
    });
  };

  const handleDeleteTrade = (id: string) => {
    setError(null);
    startTransition(async () => {
      const res = await deleteCryptoTradeAction(id);
      if (!res.ok) setError(res.message);
      else setStatusMsg(res.message ?? "Trade removed.");
    });
  };

  const activeHoldings = positions.filter((p) => p.quantityHeld > 0);
  const totalCostBasis = activeHoldings.reduce((s, p) => s + p.costBasisUsd, 0);
  const totalCurrentValue = activeHoldings.reduce(
    (s, p) => s + (p.currentValueUsd ?? p.costBasisUsd),
    0
  );
  const totalPnlUsd = totalCurrentValue - totalCostBasis;
  const totalPnlPct =
    totalCostBasis > 0 ? (totalPnlUsd / totalCostBasis) * 100 : 0;
  const computedOrderTotal =
    Number(quantity) > 0 && Number(entryPriceUsd) > 0
      ? Number(quantity) * Number(entryPriceUsd)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Crypto Portfolio &amp; Investments
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Track coins bought, entry points, live market prices, and profit/loss in USD.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isPending}
            onClick={handleRefresh}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-muted)] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${isPending ? "animate-spin" : ""}`} />
            <span>Refresh Live Prices</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setTradeModalOpen(true);
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>Record Crypto Trade</span>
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

      {/* Portfolio KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs font-semibold uppercase text-[var(--muted)]">
            Live Portfolio Value
          </p>
          <p className="mt-2 font-mono text-2xl font-bold">
            {formatUsd(totalCurrentValue)}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Across {activeHoldings.length} active coins
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs font-semibold uppercase text-[var(--muted)]">
            Total Invested (Cost Basis)
          </p>
          <p className="mt-2 font-mono text-2xl font-bold">
            {formatUsd(totalCostBasis)}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">Active entry capital</p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs font-semibold uppercase text-[var(--muted)]">
            Unrealized P&amp;L ($)
          </p>
          <p
            className={`mt-2 flex items-center gap-1.5 font-mono text-2xl font-bold ${
              totalPnlUsd >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {totalPnlUsd >= 0 ? (
              <TrendingUp className="h-5 w-5" />
            ) : (
              <TrendingDown className="h-5 w-5" />
            )}
            {formatUsd(totalPnlUsd)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs font-semibold uppercase text-[var(--muted)]">
            Return (%)
          </p>
          <p
            className={`mt-2 font-mono text-2xl font-bold ${
              totalPnlPct >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {formatPercent(totalPnlPct)}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">Live vs entry point</p>
        </div>
      </section>

      {/* Portfolio Holdings Table */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Current Holdings &amp; Entry Points</h2>
        {activeHoldings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
            Your crypto portfolio is empty. Click &ldquo;Record Crypto Trade&rdquo; to log your first coin.
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={holdingsCaptionId}
            className="table-wrapper"
          >
            <table className="pf-table">
              <caption id={holdingsCaptionId} className="visually-hidden">
                Crypto portfolio holdings with entry prices and live current prices
              </caption>
              <thead>
                <tr>
                  <th>Coin</th>
                  <th>Quantity</th>
                  <th>Avg Entry Point</th>
                  <th>Current Price</th>
                  <th>Cost Basis</th>
                  <th>Current Value</th>
                  <th>P&amp;L</th>
                  <th>Override</th>
                </tr>
              </thead>
              <tbody>
                {activeHoldings.map((pos) => {
                  const isProfit = (pos.unrealizedPnlUsd ?? 0) >= 0;
                  return (
                    <tr key={pos.coinId}>
                      <th scope="row">
                        <div className="font-bold">{pos.coinSymbol}</div>
                        <div className="text-xs font-normal text-[var(--muted)]">
                          {pos.coinName}
                        </div>
                      </th>
                      <td data-label="Quantity" className="font-mono">
                        {formatCryptoQty(pos.quantityHeld)}
                      </td>
                      <td data-label="Avg Entry Point" className="font-mono">
                        {formatCryptoPrice(pos.avgEntryPriceUsd)}
                      </td>
                      <td data-label="Current Price" className="font-mono">
                        {pos.currentPriceUsd !== null ? (
                          <div>
                            <span className="font-semibold">
                              {formatCryptoPrice(pos.currentPriceUsd)}
                            </span>
                            {pos.change24h !== null ? (
                              <span
                                className={`ml-1.5 text-xs ${
                                  pos.change24h >= 0
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-rose-600 dark:text-rose-400"
                                }`}
                              >
                                ({formatPercent(pos.change24h)} 24h)
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--muted)]">
                            Unavailable
                          </span>
                        )}
                      </td>
                      <td data-label="Cost Basis" className="font-mono">
                        {formatUsd(pos.costBasisUsd)}
                      </td>
                      <td data-label="Current Value" className="font-mono font-semibold">
                        {pos.currentValueUsd !== null
                          ? formatUsd(pos.currentValueUsd)
                          : "—"}
                      </td>
                      <td data-label="P&L" className="font-mono font-semibold">
                        {pos.unrealizedPnlUsd !== null &&
                        pos.unrealizedPnlPct !== null ? (
                          <span
                            className={
                              isProfit
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }
                          >
                            {formatUsd(pos.unrealizedPnlUsd)} (
                            {formatPercent(pos.unrealizedPnlPct)})
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td data-label="Override">
                        <button
                          type="button"
                          onClick={() => {
                            setPriceModalCoin(pos);
                            setManualPrice(
                              pos.currentPriceUsd ? String(pos.currentPriceUsd) : ""
                            );
                          }}
                          aria-label={`Set manual price for ${pos.coinSymbol}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Trade History Table */}
      <section id="history" className="space-y-3">
        <h2 className="text-lg font-semibold">Crypto Trade History</h2>
        {trades.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
            No trades logged yet.
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={tradesCaptionId}
            className="table-wrapper"
          >
            <table className="pf-table">
              <caption id={tradesCaptionId} className="visually-hidden">
                Crypto trade history
              </caption>
              <thead>
                <tr>
                  <th>Coin</th>
                  <th>Side</th>
                  <th>Quantity</th>
                  <th>Entry Price</th>
                  <th>Total (USD)</th>
                  <th>Date</th>
                  <th>Delete</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((t) => (
                  <tr key={t.id}>
                    <th scope="row">
                      {t.coinSymbol}{" "}
                      <span className="text-xs font-normal text-[var(--muted)]">
                        {t.coinName}
                      </span>
                    </th>
                    <td data-label="Side">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          t.side === "BUY"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {t.side}
                      </span>
                    </td>
                    <td data-label="Quantity" className="font-mono">
                      {formatCryptoQty(t.quantity)}
                    </td>
                    <td data-label="Entry Price" className="font-mono">
                      {formatCryptoPrice(t.entryPriceUsd)}
                    </td>
                    <td data-label="Total (USD)" className="font-mono font-semibold">
                      {formatUsd(t.totalUsd)}
                    </td>
                    <td data-label="Date" className="text-[var(--muted)]">
                      {formatDateShort(t.occurredAt)}
                    </td>
                    <td data-label="Delete">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDeleteTrade(t.id)}
                        aria-label={`Delete ${t.coinSymbol} trade`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Record Trade Modal */}
      <ModalDialog
        open={tradeModalOpen}
        onClose={() => setTradeModalOpen(false)}
        title="Record Crypto Trade"
        subtitle="Log coin bought/sold and exact entry point in USD."
      >
        <form onSubmit={handleTradeSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="crypto-preset" className="block text-sm font-medium">
                Select Coin
              </label>
              <select
                id="crypto-preset"
                value={coinPreset}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="pf-input"
              >
                {POPULAR_COINS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.symbol} — {c.name}
                  </option>
                ))}
                <option value="custom">Other Coin (Enter CoinGecko ID)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="crypto-side" className="block text-sm font-medium">
                Trade Type
              </label>
              <select
                id="crypto-side"
                value={side}
                onChange={(e) => setSide(e.target.value as "BUY" | "SELL")}
                className="pf-input"
              >
                <option value="BUY">BUY (Add to Portfolio)</option>
                <option value="SELL">SELL (Reduce / Take Profit)</option>
              </select>
            </div>
          </div>

          {coinPreset === "custom" ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label htmlFor="custom-coin-id" className="block text-xs font-medium">
                  CoinGecko ID *
                </label>
                <input
                  id="custom-coin-id"
                  type="text"
                  required
                  placeholder="e.g. pepe"
                  value={coinId}
                  onChange={(e) => setCoinId(e.target.value)}
                  className="pf-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="custom-coin-sym" className="block text-xs font-medium">
                  Symbol *
                </label>
                <input
                  id="custom-coin-sym"
                  type="text"
                  required
                  placeholder="e.g. PEPE"
                  value={coinSymbol}
                  onChange={(e) => setCoinSymbol(e.target.value)}
                  className="pf-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="custom-coin-name" className="block text-xs font-medium">
                  Name *
                </label>
                <input
                  id="custom-coin-name"
                  type="text"
                  required
                  placeholder="e.g. Pepe"
                  value={coinName}
                  onChange={(e) => setCoinName(e.target.value)}
                  className="pf-input"
                />
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="crypto-qty" className="block text-sm font-medium">
                Quantity ({coinSymbol || "Coins"}) *
              </label>
              <input
                id="crypto-qty"
                type="number"
                inputMode="decimal"
                step="any"
                min="0.00000001"
                required
                placeholder="0.5"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="pf-input font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="crypto-entry" className="block text-sm font-medium">
                Entry Price (USD per coin) *
              </label>
              <input
                id="crypto-entry"
                type="number"
                inputMode="decimal"
                step="any"
                min="0.00000001"
                required
                placeholder="150.00"
                value={entryPriceUsd}
                onChange={(e) => setEntryPriceUsd(e.target.value)}
                className="pf-input font-mono"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm flex items-center justify-between">
            <span className="text-[var(--muted)]">Total Order Value:</span>
            <span className="font-mono font-bold">
              {formatUsd(computedOrderTotal)}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="crypto-date" className="block text-sm font-medium">
                Trade Date *
              </label>
              <input
                id="crypto-date"
                type="date"
                required
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="pf-input"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="crypto-notes" className="block text-sm font-medium">
                Exchange / Notes
              </label>
              <input
                id="crypto-notes"
                type="text"
                placeholder="e.g., Binance Spot"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="pf-input"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setTradeModalOpen(false)}
              className="min-h-10 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--muted)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="min-h-10 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {isPending ? "Saving..." : "Save trade"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Manual Price Override Modal */}
      <ModalDialog
        open={Boolean(priceModalCoin)}
        onClose={() => setPriceModalCoin(null)}
        title={`Update Current Price (${priceModalCoin?.coinSymbol ?? ""})`}
        subtitle="Use this fallback if offline or tracking an unlisted token."
      >
        <form onSubmit={handleManualPriceSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="manual-price-input" className="block text-sm font-medium">
              Current Market Price (USD) *
            </label>
            <input
              id="manual-price-input"
              type="number"
              step="any"
              min="0.00000001"
              required
              value={manualPrice}
              onChange={(e) => setManualPrice(e.target.value)}
              className="pf-input font-mono"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setPriceModalCoin(null)}
              className="min-h-10 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="min-h-10 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white"
            >
              Update price
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
