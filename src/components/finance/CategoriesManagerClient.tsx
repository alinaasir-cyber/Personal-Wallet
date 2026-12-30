"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  createCategoryAction,
  createSubCategoryAction,
  deleteCategoryAction,
  deleteSubCategoryAction,
} from "@/actions/categories";

export interface ManagedCategory {
  id: string;
  name: string;
  kind: "INCOME" | "EXPENSE" | "INVESTMENT";
  domain: string;
  color: string;
  isDefault: boolean;
  transactionCount: number;
  subCategories: {
    id: string;
    name: string;
    isDefault: boolean;
  }[];
}

export function CategoriesManagerClient({
  categories,
}: {
  categories: ManagedCategory[];
}) {
  const [catName, setCatName] = useState("");
  const [catKind, setCatKind] = useState<"INCOME" | "EXPENSE" | "INVESTMENT">(
    "EXPENSE"
  );
  const [catColor, setCatColor] = useState("#0ea5e9");

  const [subParentId, setSubParentId] = useState(categories[0]?.id ?? "");
  const [subName, setSubName] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    startTransition(async () => {
      const res = await createCategoryAction({
        name: catName,
        kind: catKind,
        color: catColor,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setCatName("");
      setStatusMsg(res.message ?? "Category added.");
    });
  };

  const handleAddSubCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    startTransition(async () => {
      const res = await createSubCategoryAction({
        categoryId: subParentId,
        name: subName,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setSubName("");
      setStatusMsg(res.message ?? "Sub-category added.");
    });
  };

  const handleDeleteCategory = (id: string) => {
    setError(null);
    setStatusMsg(null);
    startTransition(async () => {
      const res = await deleteCategoryAction(id);
      if (!res.ok) setError(res.message);
      else setStatusMsg(res.message ?? "Category deleted.");
    });
  };

  const handleDeleteSubCategory = (id: string) => {
    setError(null);
    setStatusMsg(null);
    startTransition(async () => {
      const res = await deleteSubCategoryAction(id);
      if (!res.ok) setError(res.message);
      else setStatusMsg(res.message ?? "Sub-category deleted.");
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="pf-text-page font-bold tracking-tight">
          Categories &amp; Sub-Categories
        </h1>
        <p className="pf-text-body text-[var(--muted)]">
          Your 6 core categories are ready, and you can add extra main categories or sub-categories anytime.
        </p>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleAddCategory}
          className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <h2 className="pf-text-subtitle font-semibold">Add New Main Category</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="new-cat-name" className="block text-xs font-medium text-[var(--muted)]">
                Category Name *
              </label>
              <input
                id="new-cat-name"
                type="text"
                required
                placeholder="e.g., Rent & Bills, Family Support"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="pf-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="new-cat-color" className="block text-xs font-medium text-[var(--muted)]">
                Color
              </label>
              <input
                id="new-cat-color"
                type="color"
                value={catColor}
                onChange={(e) => setCatColor(e.target.value)}
                className="mt-1 h-11 w-full cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex-1 min-w-40">
              <label htmlFor="new-cat-kind" className="block text-xs font-medium text-[var(--muted)]">
                Type
              </label>
              <select
                id="new-cat-kind"
                value={catKind}
                onChange={(e) =>
                  setCatKind(e.target.value as "INCOME" | "EXPENSE" | "INVESTMENT")
                }
                className="pf-input mt-1"
              >
                <option value="EXPENSE">Expense</option>
                <option value="INCOME">Income</option>
                <option value="INVESTMENT">Investment</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="pf-btn-primary inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </button>
          </div>
        </form>

        <form
          onSubmit={handleAddSubCategory}
          className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <h2 className="pf-text-subtitle font-semibold">Add Sub-Category</h2>
          <div className="space-y-3">
            <div>
              <label htmlFor="sub-parent" className="block text-xs font-medium text-[var(--muted)]">
                Parent Category *
              </label>
              <select
                id="sub-parent"
                required
                value={subParentId}
                onChange={(e) => setSubParentId(e.target.value)}
                className="pf-input mt-1"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.kind})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-44">
                <label htmlFor="new-sub-name" className="block text-xs font-medium text-[var(--muted)]">
                  Sub-Category Name *
                </label>
                <input
                  id="new-sub-name"
                  type="text"
                  required
                  placeholder="e.g., Rental Income, Massage, Pre-Workout"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  className="pf-input mt-1"
                />
              </div>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Add Sub-Category
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Category Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <div>
                    <h3 className="font-semibold">{cat.name}</h3>
                    <p className="text-xs text-[var(--muted)]">
                      {cat.kind} · {cat.transactionCount} transactions
                    </p>
                  </div>
                </div>
                {!cat.isDefault ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDeleteCategory(cat.id)}
                    aria-label={`Delete ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--muted)]">
                    Core
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {cat.subCategories.length === 0 ? (
                  <span className="text-xs text-[var(--muted)]">No sub-categories yet</span>
                ) : (
                  cat.subCategories.map((sub) => (
                    <span
                      key={sub.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs"
                    >
                      <span>{sub.name}</span>
                      {!sub.isDefault ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDeleteSubCategory(sub.id)}
                          aria-label={`Remove ${sub.name}`}
                          className="ml-0.5 text-[var(--muted)] hover:text-red-600"
                        >
                          ×
                        </button>
                      ) : null}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
