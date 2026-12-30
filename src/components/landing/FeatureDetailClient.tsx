import Link from "next/link";
import { ArrowRight, CheckCircle2, Wallet } from "lucide-react";
import { FeaturesMenu } from "@/components/landing/FeaturesMenu";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { FEATURE_LIST, type FeaturePageData } from "@/lib/features-catalog";

export function FeatureDetailClient({
  feature,
  isAuthenticated,
}: {
  feature: FeaturePageData;
  isAuthenticated: boolean;
}) {
  const primaryHref = isAuthenticated ? "/dashboard" : "/signup";
  const primaryLabel = isAuthenticated ? "Open Dashboard" : "Start for free";
  const related = FEATURE_LIST.filter((item) => item.slug !== feature.slug).slice(
    0,
    4
  );

  return (
    <div className="pw-landing relative min-h-screen overflow-x-clip">
      <div
        aria-hidden="true"
        className="pw-landing-grid-bg pointer-events-none absolute inset-x-0 top-0 h-[760px]"
      />

      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-40 border-b border-[#0f172a]/[0.07] bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] text-white shadow-[0_8px_20px_-6px_rgba(16,185,129,0.45)]">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-[15px] font-extrabold tracking-tight text-[#0f1728]">
              Personal Wallet
            </span>
          </Link>

          <nav
            aria-label="Feature navigation"
            className="hidden items-center gap-7 text-[13.5px] font-semibold text-[#0f1728]/70 md:flex"
          >
            <FeaturesMenu isAuthenticated={isAuthenticated} />
            <a
              href="#how-it-works"
              className="transition-colors hover:text-[#0f1728]"
            >
              How it Works
            </a>
            <Link href="/#faq" className="transition-colors hover:text-[#0f1728]">
              FAQ
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                href="/forex"
                className="hidden rounded-full border border-[#0f172a]/[0.1] bg-white/85 px-4 py-2 text-[13px] font-bold text-[#0f1728] transition hover:border-[#12d6a0]/50 sm:inline-flex"
              >
                Forex Hub
              </Link>
            ) : (
              <Link
                href="/signin"
                className="rounded-full border border-[#0f172a]/[0.1] bg-white/85 px-4 py-2 text-[13px] font-bold text-[#0f1728] transition hover:border-[#10b981]/35"
              >
                Sign in
              </Link>
            )}
            <Link
              href={primaryHref}
              className="pw-brand-cta inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-4 pb-14 pt-16 text-center sm:px-6 lg:px-8">
          <span className="pw-section-badge inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em]">
            {feature.eyebrow}
          </span>
          <h1 className="mx-auto mt-5 max-w-3xl text-[36px] font-extrabold leading-[1.1] tracking-tight text-[#0f1728] sm:text-[50px]">
            {feature.title}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[15.5px] leading-relaxed text-slate-500">
            {feature.subtitle}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={primaryHref}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0f1728] px-6 text-[13.5px] font-bold text-white shadow-sm transition-colors hover:bg-[#1e293b]"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-11 items-center rounded-full border border-slate-200/90 bg-white/90 px-6 text-[13.5px] font-semibold text-[#0f1728] transition-colors hover:bg-white"
            >
              How it Works
            </a>
          </div>

          {/* Hero Workspace Preview Window */}
          <div className="mx-auto mt-12 max-w-4xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-[0_28px_70px_-18px_rgba(15,23,42,0.16)]">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>
              <span className="text-[11.5px] font-bold text-slate-400">
                {feature.heroWindowTitle}
              </span>
              <span className="w-10" />
            </div>

            <div className="p-6">
              <div className="grid gap-3.5 sm:grid-cols-3">
                {feature.heroKpis.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-white p-4"
                  >
                    <p className="text-[11.5px] font-semibold text-slate-400">
                      {kpi.label}
                    </p>
                    <p className="mt-1.5 text-[24px] font-extrabold tracking-tight text-[#0f1728]">
                      {kpi.value}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#12d6a0]">
                      {kpi.sub}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200/75 bg-white">
                {feature.heroRows.map((row) => (
                  <div
                    key={row.col1}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px]"
                  >
                    <span className="font-bold text-[#0f1728]">{row.col1}</span>
                    <span className="text-slate-400">{row.col2}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-[#059669]">
                        {row.col3}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        {row.badge}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Alternating Breakdown Sections */}
        <section className="mx-auto max-w-6xl space-y-16 px-4 py-10 sm:px-6 lg:px-8">
          {feature.sections.map((section, idx) => {
            const reversed = idx % 2 === 1;
            return (
              <div
                key={section.title}
                className="grid items-center gap-10 lg:grid-cols-2"
              >
                <div className={reversed ? "lg:order-2" : undefined}>
                  <h2 className="text-[28px] font-extrabold leading-tight tracking-tight text-[#0f1728] sm:text-[34px]">
                    {section.title}
                  </h2>
                  <p className="mt-3 text-[14.5px] leading-relaxed text-slate-500">
                    {section.description}
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {section.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-2.5 text-[13.5px] font-medium text-[#0f1728]"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#12d6a0]"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={reversed ? "lg:order-1" : undefined}>
                  <div className="rounded-2xl border border-slate-200/85 bg-white p-6 shadow-[0_20px_50px_-18px_rgba(15,23,42,0.12)]">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                      <span className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                        {section.cardLabel}
                      </span>
                      <span className="rounded-full bg-[#12d6a0]/12 px-3 py-1 text-[12px] font-extrabold text-[#059669]">
                        {section.cardMetric}
                      </span>
                    </div>
                    <div className="mt-4 space-y-2.5">
                      {section.cardRows.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 px-4 py-3 text-[13px]"
                        >
                          <span className="font-semibold text-[#0f1728]">
                            {row.label}
                          </span>
                          <span
                            className={`font-bold ${
                              row.tone === "mint"
                                ? "text-[#059669]"
                                : row.tone === "rose"
                                  ? "text-rose-500"
                                  : "text-slate-600"
                            }`}
                          >
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* How it Works for this Module */}
        <HowItWorksSection
          steps={feature.howItWorks}
          eyebrow={feature.eyebrow}
          heading="How it works"
        />

        {/* Explore More of Personal Wallet */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200/80 bg-white/85 p-7 shadow-xs sm:p-9">
            <h2 className="text-[20px] font-extrabold text-[#0f1728]">
              Explore more of Personal Wallet
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/features/${item.slug}`}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-[#12d6a0]/50 hover:shadow-md"
                >
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    {item.eyebrow}
                  </p>
                  <p className="mt-1.5 text-[14px] font-bold text-[#0f1728] group-hover:text-[#059669]">
                    {item.title}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
