"use client";

import { useMemo, useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";

const PAIR_OPTIONS = [
  { code: "CHF", country: "CH" },
  { code: "EUR", country: "EU" },
  { code: "GBP", country: "GB" },
  { code: "USD", country: "US" },
  { code: "JPY", country: "JP" },
  { code: "CAD", country: "CA" },
  { code: "AUD", country: "AU" },
  { code: "NZD", country: "NZ" },
];

const IMPACT_OPTIONS = [
  { id: "3", label: "High", dot: "bg-rose-500" },
  { id: "2", label: "Medium", dot: "bg-amber-400" },
  { id: "1", label: "Low", dot: "bg-emerald-500" },
];

export function ForexEconomicCalendarClient({
  sessionDateLabel,
}: {
  sessionDateLabel: string;
}) {
  const [selectedPairs, setSelectedPairs] = useState<string[]>([
    "CHF",
    "EUR",
    "GBP",
    "USD",
  ]);
  const [allPairsMode, setAllPairsMode] = useState(true);
  const [selectedImpacts, setSelectedImpacts] = useState<string[]>(["1", "2", "3"]);

  const togglePair = (code: string) => {
    setAllPairsMode(false);
    setSelectedPairs((prev) => {
      if (prev.includes(code)) {
        const next = prev.filter((c) => c !== code);
        return next.length > 0 ? next : [code];
      }
      return [...prev, code];
    });
  };

  const toggleImpact = (id: string) => {
    setSelectedImpacts((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((x) => x !== id);
        return next.length > 0 ? next : [id];
      }
      return [...prev, id];
    });
  };

  const widgetUrl = useMemo(() => {
    const url = new URL("https://widget.myfxbook.com/widget/calendar.html");
    url.searchParams.set("lang", "en");
    url.searchParams.set("impacts", selectedImpacts.join(","));
    if (!allPairsMode && selectedPairs.length > 0) {
      url.searchParams.set("symbols", selectedPairs.join(","));
    }
    return url.toString();
  }, [allPairsMode, selectedPairs, selectedImpacts]);

  return (
    <div className="space-y-4">
      <header className="pf-card pf-card-hover flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-[#0f172a]/[0.08] bg-[linear-gradient(115deg,#effcf7_0%,#f5f7ff_52%,#e5f6f0_100%)] px-5 py-4 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
        <div className="min-w-0">
          <h1 className="!font-sans !text-[20px] !font-extrabold !leading-[26px] !tracking-tight !text-[#0f1728]">
            Economic Calendar
          </h1>
          <p className="mt-0.5 !font-sans !text-[13.5px] !font-medium !leading-[21px] !text-[#0f1728]/60">
            Focus on the events that can move your sessions and liquidity.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-[#0f172a]/[0.08] bg-white/85 px-3.5 py-2 shadow-[0_8px_20px_-10px_rgba(15,23,42,0.12)]">
          <CalendarIcon className="h-4 w-4 shrink-0 text-[#12d6a0]" aria-hidden="true" />
          <div>
            <p className="!font-sans !text-[10.88px] !font-bold !leading-[15px] uppercase tracking-[0.08em] !text-[#0f1728]/50">
              SESSION DATE
            </p>
            <p className="!font-sans !text-[13.44px] !font-bold !leading-[20px] !text-[#0f1728]">
              {sessionDateLabel}
            </p>
          </div>
        </div>
      </header>

      {/* Pairs & Impact Filter Bar */}
      <section className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 rounded-2xl border border-[#0f172a]/[0.08] bg-[linear-gradient(110deg,rgba(248,250,252,0.92)_0%,rgba(255,255,255,0.92)_52%,rgba(239,252,247,0.9)_100%)] p-4 shadow-[0_14px_34px_-14px_rgba(15,23,42,0.08)] backdrop-blur-sm sm:p-5">
        <div className="min-w-0 space-y-2">
          <span className="block !font-sans !text-[11px] !font-bold !leading-4 uppercase tracking-[0.08em] text-[#0f1728]/60">
            PAIRS
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAllPairsMode(true)}
              aria-pressed={allPairsMode}
              className={`rounded-full border px-3.5 py-1.5 font-sans text-[13px] font-bold transition-all hover:shadow-xs ${
                allPairsMode
                  ? "border-transparent bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] text-white shadow-[0_8px_18px_-6px_rgba(16,185,129,0.4)]"
                  : "border-[#0f172a]/[0.1] bg-white/90 text-[#0f1728]/75 hover:border-[#12d6a0]/50 hover:text-[#0f1728]"
              }`}
            >
              All
            </button>
            {PAIR_OPTIONS.map((p) => {
              const active = !allPairsMode && selectedPairs.includes(p.code);
              return (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => togglePair(p.code)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-sans text-[13px] font-semibold transition-all hover:shadow-xs ${
                    active
                      ? "border-[#12d6a0]/55 bg-[#12d6a0]/12 text-[#0b6e58]"
                      : "border-[#0f172a]/[0.08] bg-white/85 text-[#0f1728]/75 hover:border-[#10b981]/35 hover:text-[#0f1728]"
                  }`}
                >
                  <span
                    className={`text-[10px] font-extrabold tracking-wide ${
                      active ? "text-[#0ea58a]" : "text-[#0f1728]/45"
                    }`}
                  >
                    {p.country}
                  </span>
                  {p.code}
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 space-y-2">
          <span className="block !font-sans !text-[11px] !font-bold !leading-4 uppercase tracking-[0.08em] text-[#0f1728]/60">
            IMPACT
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedImpacts(["1", "2", "3"])}
              aria-pressed={selectedImpacts.length === 3}
              className={`rounded-full border px-3.5 py-1.5 font-sans text-[13px] font-bold transition-all hover:shadow-xs ${
                selectedImpacts.length === 3
                  ? "border-transparent bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] text-white shadow-[0_8px_18px_-6px_rgba(16,185,129,0.4)]"
                  : "border-[#0f172a]/[0.1] bg-white/90 text-[#0f1728]/75 hover:border-[#12d6a0]/50 hover:text-[#0f1728]"
              }`}
            >
              All
            </button>
            {IMPACT_OPTIONS.map((imp) => {
              const active = selectedImpacts.includes(imp.id);
              return (
                <button
                  key={imp.id}
                  type="button"
                  onClick={() => toggleImpact(imp.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-[13px] font-semibold transition-all hover:shadow-xs ${
                    active
                      ? "border-[#0f172a]/[0.12] bg-white text-[#0f1728] shadow-xs"
                      : "border-[#0f172a]/[0.06] bg-white/55 text-[#0f1728]/45 opacity-75 hover:opacity-100"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${imp.dot}`} />
                  {imp.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Myfxbook Economic Calendar Widget */}
      <div className="pf-card overflow-hidden rounded-2xl border border-[#0f172a]/[0.08] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
        <iframe
          key={widgetUrl}
          src={widgetUrl}
          title="Myfxbook Live Economic Calendar"
          className="h-[720px] w-full border-0"
          loading="lazy"
        />
      </div>
    </div>
  );
}
