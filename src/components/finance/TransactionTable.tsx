"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { deleteTransactionAction } from "@/actions/transactions";
import { TransactionModal } from "@/components/finance/TransactionModal";
import type {
  CategoryOption,
  EditableTransaction,
  VacationTripOption,
} from "@/components/finance/TransactionModal";
import { formatDateShort, formatUsd } from "@/lib/format";

export interface TransactionRow extends EditableTransaction {
  categoryName: string;
  categoryDomain: CategoryOption["domain"];
  categoryColor: string;
  kind: "INCOME" | "EXPENSE" | "INVESTMENT";
  subCategoryName: string | null;
}

interface TransactionTableProps {
  rows: TransactionRow[];
  categories: CategoryOption[];
  knownGyms?: string[];
  vacationTrips?: VacationTripOption[];
  caption?: string;
  emptyMessage?: string;
  titleHeading?: string;
  dateHeading?: string;
  amountHeading?: string;
}

function renderMetadataTags(row: TransactionRow): string[] {
  const tags: string[] = [];
  if (row.gymName) tags.push(`Gym: ${row.gymName}`);
  if (row.itemName) tags.push(row.itemName);
  if (row.tripName) tags.push(`Trip: ${row.tripName}`);
  if (row.venueName) tags.push(`Place: ${row.venueName}`);
  if (row.travelParty) {
    tags.push(
      row.travelParty === "TWO_PEOPLE"
        ? "2 People"
        : row.travelParty === "GROUP"
          ? "Group"
          : "Solo"
    );
  }
  if (row.healthFor === "OTHER") {
    tags.push(`For: ${row.personName || "Someone Else"}`);
  } else if (row.healthFor === "SELF") {
    tags.push("For: Self");
  }
  if (row.facilityType) tags.push(row.facilityType);
  if (row.paymentMethod) tags.push(`Paid via ${row.paymentMethod}`);
  return tags;
}

export function TransactionTable({
  rows,
  categories,
  knownGyms = [],
  vacationTrips = [],
  caption = "Financial transactions",
  emptyMessage = "No transactions recorded for this period yet.",
  titleHeading = "Item",
  dateHeading = "Date",
  amountHeading = "Amount",
}: TransactionTableProps) {
  const captionId = useId();
  const [editing, setEditing] = useState<TransactionRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleDelete = (id: string) => {
    setError(null);
    setDeletingId(id);
    startTransition(async () => {
      const res = await deleteTransactionAction(id);
      setDeletingId(null);
      if (!res.ok) setError(res.message);
    });
  };

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center">
        <p className="text-sm font-medium text-[var(--muted)]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      {error ? (
        <div
          role="alert"
          className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      ) : null}

      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="table-wrapper"
      >
        <table className="pf-table">
          <caption id={captionId} className="visually-hidden">
            {caption}
          </caption>
          <thead>
            <tr>
              <th>{titleHeading}</th>
              <th>Category</th>
              <th>Details</th>
              <th>{dateHeading}</th>
              <th>{amountHeading}</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const tags = renderMetadataTags(row);
              const isIncome = row.kind === "INCOME";
              const isInvestment = row.kind === "INVESTMENT";
              return (
                <tr key={row.id} className="hover:bg-[var(--surface-muted)]/50">
                  <th scope="row">
                    <div className="font-semibold text-[var(--foreground)]">
                      {row.title}
                    </div>
                    {row.notes ? (
                      <p className="mt-0.5 text-xs font-normal text-[var(--muted)] line-clamp-1">
                        {row.notes}
                      </p>
                    ) : null}
                  </th>
                  <td data-label="Category">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: row.categoryColor }}
                      />
                      {row.categoryName}
                    </span>
                    {row.subCategoryName ? (
                      <span className="ml-1.5 text-xs text-[var(--muted)]">
                        / {row.subCategoryName}
                      </span>
                    ) : null}
                  </td>
                  <td data-label="Details">
                    <div className="flex flex-wrap gap-1">
                      {tags.length > 0 ? (
                        tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-xs text-[var(--muted)]"
                          >
                            {tag}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[var(--muted)]">—</span>
                      )}
                      {row.medicalReceiptName ? (
                        <a
                          href={`/api/transactions/${row.id}/receipt`}
                          download
                          aria-label={`Download receipt ${row.medicalReceiptName}`}
                          title={row.medicalReceiptName}
                          className="rounded-md border border-emerald-500/30 bg-emerald-500/5 px-2 py-0.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                        >
                          Receipt
                        </a>
                      ) : null}
                      {row.datePhotoName ? (
                        <a
                          href={`/api/transactions/${row.id}/date-photo`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`View outing photo ${row.datePhotoName}`}
                          title={row.datePhotoName}
                          className="rounded-md border border-rose-500/30 bg-rose-500/5 px-2 py-0.5 text-xs font-medium text-rose-700 hover:bg-rose-500/10 dark:text-rose-300"
                        >
                          Photo
                        </a>
                      ) : null}
                    </div>
                  </td>
                  <td data-label="Date" className="whitespace-nowrap text-[var(--muted)]">
                    {formatDateShort(row.occurredAt)}
                  </td>
                  <td data-label="Amount" className="whitespace-nowrap font-mono font-semibold">
                    <span
                      className={
                        isIncome
                          ? "text-emerald-600 dark:text-emerald-400"
                          : isInvestment
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-[var(--foreground)]"
                      }
                    >
                      {isIncome ? "+" : isInvestment ? "" : "-"}
                      {formatUsd(row.amountUsd)}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="flex items-center gap-1.5">
                      {row.categoryDomain === "INVESTMENT" ? (
                        <Link
                          href="/investments"
                          aria-label={`View ${row.title} in Crypto Portfolio`}
                          title="Manage in Crypto & Investments"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditing(row)}
                          aria-label={`Edit ${row.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isPending && deletingId === row.id}
                        onClick={() => handleDelete(row.id)}
                        aria-label={`Delete ${row.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-red-600 dark:hover:text-red-400 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <TransactionModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        categories={categories}
        knownGyms={knownGyms}
        vacationTrips={vacationTrips}
        initial={editing}
      />
    </>
  );
}
