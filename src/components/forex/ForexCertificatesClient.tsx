"use client";

import { useState, useTransition } from "react";
import { Award, ImagePlus, Plus, Trash2, X } from "lucide-react";
import {
  createForexCertificateAction,
  deleteForexCertificateAction,
} from "@/actions/forex/certificates";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { FOREX_CERT_TYPES } from "@/lib/forex-defaults";
import { formatDateShort } from "@/lib/format";

export interface SerializedCertificate {
  id: string;
  certificateNo: string;
  certType: string;
  issuedAt: string;
  issuedBy: string;
  title: string | null;
  imageData: string;
}

export function ForexCertificatesClient({
  certificates,
}: {
  certificates: SerializedCertificate[];
}) {
  const [filterType, setFilterType] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [previewCert, setPreviewCert] = useState<SerializedCertificate | null>(
    null
  );

  const [imageData, setImageData] = useState("");
  const [certificateNo, setCertificateNo] = useState("");
  const [certType, setCertType] = useState<string>("");
  const [issuedAt, setIssuedAt] = useState("");
  const [issuedBy, setIssuedBy] = useState("");
  const [title, setTitle] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError("Please select an image smaller than 4 MB.");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageData(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createForexCertificateAction({
        certificateNo,
        certType,
        issuedAt,
        issuedBy,
        title: title || null,
        imageData,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setModalOpen(false);
      setImageData("");
      setCertificateNo("");
      setCertType("");
      setIssuedAt("");
      setIssuedBy("");
      setTitle("");
    });
  };

  const handleDelete = (id: string) => {
    setError(null);
    startTransition(async () => {
      const res = await deleteForexCertificateAction(id);
      if (!res.ok) setError(res.message);
    });
  };

  const filtered =
    filterType === "ALL"
      ? certificates
      : certificates.filter((c) => c.certType === filterType);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="pf-card pf-card-hover relative isolate overflow-hidden rounded-[1.5rem] border border-[#0f172a]/[0.08] bg-[linear-gradient(120deg,#effcf7_0%,#f5f7ff_52%,#e5f6f0_100%)] p-6 text-[#0f1728] shadow-[0_18px_40px_rgba(15,23,42,0.08)] sm:p-7">
        <div className="pointer-events-none absolute -left-12 -top-20 h-56 w-56 rounded-full bg-[#12d6a0]/14 blur-3xl" />
        <div className="pointer-events-none absolute -right-12 -bottom-24 h-64 w-64 rounded-full bg-[#10b981]/16 blur-3xl" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-8 top-1/2 hidden h-36 w-64 -translate-y-1/2 sm:block"
        >
          {/* Back frosted certificate card */}
          <div className="absolute left-0 top-2 h-24 w-36 rotate-[-7deg] overflow-hidden rounded-xl border border-[#10b981]/15 bg-white/75 p-3 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.1)] backdrop-blur-sm">
            <span className="absolute -left-5 top-3 h-2.5 w-20 -rotate-45 bg-[#10b981]/10" />
            <div className="mt-2 flex items-center justify-between">
              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#10b981]/20 bg-[#10b981]/10 text-[#10b981]/70">
                <Award className="h-3.5 w-3.5" />
              </span>
              <span className="h-1.5 w-7 rounded-full bg-slate-200/90" />
            </div>
            <div className="mt-3.5 space-y-1.5">
              <span className="block h-1.5 w-20 rounded-full bg-slate-200/90" />
              <span className="block h-1.5 w-16 rounded-full bg-slate-200/70" />
              <span className="block h-1.5 w-24 rounded-full bg-slate-200/55" />
            </div>
          </div>

          {/* Front frosted certificate card */}
          <div className="absolute bottom-1 right-0 h-28 w-44 rotate-[4deg] rounded-xl border border-[#10b981]/20 bg-white/92 p-3.5 shadow-[0_18px_36px_-12px_rgba(15,23,42,0.14)] backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#12d6a0]/35 bg-[#12d6a0]/12 text-[#0ea58a]">
                <Award className="h-4 w-4" />
              </span>
              <span className="h-2.5 w-9 rounded-full bg-[#10b981]/28" />
            </div>
            <div className="mt-3.5 space-y-1.5">
              <span className="block h-1.5 w-28 rounded-full bg-slate-300/80" />
              <span className="block h-1.5 w-24 rounded-full bg-slate-200/90" />
              <span className="block h-1.5 w-16 rounded-full bg-slate-200/70" />
            </div>
            {/* Gold seal badge */}
            <span className="absolute -bottom-2.5 -right-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-amber-400/80 bg-[radial-gradient(circle_at_35%_30%,#fef3c7_0%,#fcd34d_65%,#f59e0b_100%)] text-amber-800 shadow-[0_8px_18px_-4px_rgba(245,158,11,0.45)]">
              <Award className="h-4 w-4" />
            </span>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <h1 className="font-sans text-[24px] leading-tight font-extrabold tracking-tight !text-[#0f1728] sm:text-[26px]">
            Your Certificates
          </h1>
          <p className="mt-1.5 max-w-lg font-sans text-sm leading-relaxed text-[#0f1728]/65">
            Every passed phase, funded account and payout, framed and kept in one place.
          </p>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setModalOpen(true);
            }}
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#12d6a0_0%,#10b981_100%)] px-5 py-2 font-sans text-sm font-bold text-white shadow-[0_10px_24px_-6px_rgba(16,185,129,0.45)] transition-all hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            <span>Add Certificate</span>
          </button>
        </div>
      </section>

      {/* Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterType("ALL")}
          aria-pressed={filterType === "ALL"}
          className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 font-sans text-[13px] font-semibold leading-[21px] transition-colors ${
            filterType === "ALL"
              ? "border-emerald-500 bg-emerald-50/80 text-emerald-600 shadow-xs dark:border-emerald-500/80 dark:bg-emerald-50/80 dark:text-emerald-700"
              : "border-slate-200 !bg-white text-slate-600 hover:border-emerald-300 hover:bg-white dark:border-slate-200 dark:!bg-white dark:text-slate-600"
          }`}
        >
          <span>All Certificates</span>
          <span
            className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-center text-[11px] font-bold leading-none ${
              filterType === "ALL"
                ? "bg-emerald-500 text-white"
                : "bg-slate-100 text-slate-500 dark:bg-slate-100 dark:text-slate-500"
            }`}
          >
            {certificates.length}
          </span>
        </button>
        {FOREX_CERT_TYPES.map((type) => {
          const count = certificates.filter((c) => c.certType === type).length;
          const active = filterType === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              aria-pressed={active}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 font-sans text-[13px] font-semibold leading-[21px] transition-colors ${
                active
                  ? "border-emerald-500 bg-emerald-50/80 text-emerald-600 shadow-xs dark:border-emerald-500/80 dark:bg-emerald-50/80 dark:text-emerald-700"
                  : "border-slate-200 !bg-white text-slate-600 hover:border-emerald-300 hover:bg-white dark:border-slate-200 dark:!bg-white dark:text-slate-600"
              }`}
            >
              <span>{type === "Leaderboard" ? "Ryzelog Leaderboard" : type}</span>
              <span
                className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-center text-[11px] font-bold leading-none ${
                  active
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-100 text-slate-500 dark:bg-slate-100 dark:text-slate-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {error && !modalOpen ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      ) : null}

      {/* Gallery */}
      {filtered.length === 0 ? (
        <div className="pf-card pf-card-hover rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-amber-500">
            <Award className="h-6 w-6" />
          </div>
          <h2 className="pf-text-subtitle font-bold">No certificates yet</h2>
          <p className="text-xs text-[var(--muted)]">
            Upload your first certificate to start your collection.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="pf-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
          >
            + Add Certificate
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cert) => (
            <article
              key={cert.id}
              className="pf-card pf-card-hover overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            >
              <button
                type="button"
                onClick={() => setPreviewCert(cert)}
                className="block w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-muted)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cert.imageData}
                  alt={cert.title || cert.certificateNo}
                  className="h-48 w-full object-cover transition-transform duration-300 hover:scale-105"
                />
              </button>
              <div className="p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                      {cert.certType}
                    </span>
                    <h3 className="mt-1.5 font-bold text-sm">
                      {cert.title || cert.certificateNo}
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(cert.id)}
                    aria-label={`Delete certificate ${cert.certificateNo}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[var(--muted)]">
                  Issued by <strong>{cert.issuedBy}</strong> · #{cert.certificateNo}
                </p>
                <p className="text-[11px] text-[var(--muted)]">
                  {formatDateShort(cert.issuedAt)}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add Certificate Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => {
          setError(null);
          setIsDragging(false);
          setModalOpen(false);
        }}
        maxWidthClass="forex-cert-dialog"
        title="Add Certificate"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
            >
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="cert-file"
              className="block text-[12px] font-semibold text-slate-600"
            >
              Certificate image *
            </label>
            <label
              htmlFor="cert-file"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFileChange(e.dataTransfer.files?.[0]);
              }}
              className={`relative flex min-h-[248px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed p-5 text-center transition-colors ${
                isDragging
                  ? "border-[#0ec493] bg-[#e3f9f2]/50"
                  : "border-slate-300 bg-white hover:border-[#0ec493]/70 hover:bg-slate-50/40"
              }`}
            >
              {imageData ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageData}
                    alt="Selected certificate preview"
                    className="max-h-[210px] w-full rounded-xl object-contain"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setImageData("");
                    }}
                    aria-label="Remove selected image"
                    className="absolute right-2.5 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/70 text-white transition-colors hover:bg-slate-900"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <>
                  <ImagePlus
                    className="h-9 w-9 text-[#0ec493]"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                  <span className="mt-3 text-[13px] font-medium text-slate-400">
                    Drag &amp; drop or click to upload
                  </span>
                  <span className="mt-1 text-[11px] font-medium text-slate-400/80">
                    JPG, PNG, WebP or GIF, up to 4 MB
                  </span>
                </>
              )}
              <input
                id="cert-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
                className="visually-hidden"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cert-no"
              className="block text-[12px] font-semibold text-slate-600"
            >
              Certificate No *
            </label>
            <input
              id="cert-no"
              type="text"
              required
              placeholder="e.g. FN-2026-001234"
              value={certificateNo}
              onChange={(e) => setCertificateNo(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[13.5px] text-[#0f1728] placeholder:text-slate-400 focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="cert-type"
                className="block text-[12px] font-semibold text-slate-600"
              >
                Type *
              </label>
              <select
                id="cert-type"
                required
                value={certType}
                onChange={(e) => setCertType(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[13.5px] font-medium text-[#0f1728] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
              >
                <option value="">Select type</option>
                {FOREX_CERT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="cert-date"
                className="block text-[12px] font-semibold text-slate-600"
              >
                Date of Issue *
              </label>
              <input
                id="cert-date"
                type="date"
                required
                value={issuedAt}
                onChange={(e) => setIssuedAt(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[13.5px] text-[#0f1728] focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cert-by"
              className="block text-[12px] font-semibold text-slate-600"
            >
              Issued By *
            </label>
            <input
              id="cert-by"
              type="text"
              required
              placeholder="FTMO, FundedNext, The5ers..."
              value={issuedBy}
              onChange={(e) => setIssuedBy(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[13.5px] text-[#0f1728] placeholder:text-slate-400 focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cert-title"
              className="block text-[12px] font-semibold text-slate-600"
            >
              Title
            </label>
            <input
              id="cert-title"
              type="text"
              placeholder="2-Step Challenge P1 | 100K"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[13.5px] text-[#0f1728] placeholder:text-slate-400 focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setModalOpen(false);
              }}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-5 text-[13.5px] font-bold text-[#0f1728] transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending || !imageData}
              className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-5 text-[13.5px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(16,185,129,0.55)] transition-all hover:brightness-[1.03] disabled:opacity-50"
            >
              {isPending ? "Uploading..." : "Add Certificate"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Lightbox Preview Modal */}
      <ModalDialog
        open={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        title={previewCert?.title || previewCert?.certificateNo || "Certificate"}
        subtitle={
          previewCert
            ? `${previewCert.certType} · Issued by ${previewCert.issuedBy}`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {previewCert ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={previewCert.imageData}
            alt={previewCert.title || previewCert.certificateNo}
            className="w-full rounded-xl border border-[var(--border)] object-contain"
          />
        ) : null}
      </ModalDialog>
    </div>
  );
}
