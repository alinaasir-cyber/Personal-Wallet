"use client";

import { useId, useMemo, useState, useTransition } from "react";
import { upsertTransactionAction } from "@/actions/transactions";
import { ModalDialog } from "@/components/ui/ModalDialog";
import {
  GYM_GEAR_PRESETS,
  SUPPLEMENT_PRESETS,
  VITAMIN_PRESETS,
} from "@/lib/default-categories";
import { toDateInputValue } from "@/lib/format";

export interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  kind: "INCOME" | "EXPENSE" | "INVESTMENT";
  domain: "INCOME" | "GYM" | "VACATION" | "HEALTH" | "DATE" | "INVESTMENT" | "CUSTOM";
  color: string;
  subCategories: { id: string; name: string; slug: string }[];
}

export interface VacationTripOption {
  id: string;
  name: string;
  destination: string;
  travelParty: "SOLO" | "TWO_PEOPLE" | "GROUP";
}

export interface EditableTransaction {
  id: string;
  categoryId: string;
  subCategoryId: string | null;
  title: string;
  amountUsd: number;
  occurredAt: string;
  notes: string | null;
  paymentMethod: string | null;
  vacationTripId: string | null;
  gymName: string | null;
  gymSubType: string | null;
  itemName: string | null;
  tripName: string | null;
  venueName: string | null;
  travelParty: string | null;
  healthFor: string | null;
  personName: string | null;
  facilityType: string | null;
  medicalReceiptName: string | null;
  datePhotoName: string | null;
}

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  categories: CategoryOption[];
  defaultDomain?: CategoryOption["domain"];
  knownGyms?: string[];
  vacationTrips?: VacationTripOption[];
  defaultVacationTripId?: string;
  initial?: EditableTransaction | null;
}

function TransactionModalForm({
  onClose,
  nonInvestmentCats,
  defaultCatId,
  knownGyms,
  vacationTrips,
  defaultVacationTripId,
  forcedIncome,
  initial,
}: {
  onClose: () => void;
  nonInvestmentCats: CategoryOption[];
  defaultCatId: string;
  knownGyms: string[];
  vacationTrips: VacationTripOption[];
  defaultVacationTripId?: string;
  forcedIncome: boolean;
  initial: EditableTransaction | null;
}) {
  const [categoryId, setCategoryId] = useState(defaultCatId);
  const [subCategoryId, setSubCategoryId] = useState(initial?.subCategoryId ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [amountUsd, setAmountUsd] = useState(
    initial ? String(initial.amountUsd) : ""
  );
  const [occurredAt, setOccurredAt] = useState(
    initial ? toDateInputValue(initial.occurredAt) : toDateInputValue()
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [paymentMethod, setPaymentMethod] = useState(initial?.paymentMethod ?? "");
  const [vacationTripId, setVacationTripId] = useState(
    initial?.vacationTripId ?? defaultVacationTripId ?? ""
  );

  const [gymName, setGymName] = useState(initial?.gymName ?? "");
  const [gymSubType, setGymSubType] = useState(initial?.gymSubType ?? "MEMBERSHIP");
  const [itemName, setItemName] = useState(initial?.itemName ?? "");
  const [tripName, setTripName] = useState(initial?.tripName ?? "");
  const [venueName, setVenueName] = useState(initial?.venueName ?? "");
  const [travelParty, setTravelParty] = useState(initial?.travelParty ?? "SOLO");
  const [healthFor, setHealthFor] = useState(initial?.healthFor ?? "SELF");
  const [personName, setPersonName] = useState(initial?.personName ?? "");
  const [facilityType, setFacilityType] = useState(
    initial?.facilityType ?? "HOSPITAL"
  );
  const [medicalReceiptData, setMedicalReceiptData] = useState("");
  const [medicalReceiptName, setMedicalReceiptName] = useState("");
  const [removeMedicalReceipt, setRemoveMedicalReceipt] = useState(false);
  const [datePhotoData, setDatePhotoData] = useState("");
  const [datePhotoName, setDatePhotoName] = useState("");
  const [removeDatePhoto, setRemoveDatePhoto] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isPending, startTransition] = useTransition();

  const gymListId = useId();
  const itemListId = useId();
  const medicalReceiptInputId = useId();
  const datePhotoInputId = useId();

  const selectedCategory = nonInvestmentCats.find((c) => c.id === categoryId);
  const selectedVacationTrip = vacationTrips.find((trip) => trip.id === vacationTripId);
  const selectedSub = selectedCategory?.subCategories.find(
    (s) => s.id === subCategoryId
  );

  const handleMedicalReceiptChange = (file: File | undefined) => {
    if (!file) return;
    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];
    if (!allowedTypes.includes(file.type)) {
      setError("Upload a PDF, JPG, PNG, or WebP receipt.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Medical receipt must be 4 MB or smaller.");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("Could not read the selected receipt.");
        return;
      }
      setMedicalReceiptData(reader.result);
      setMedicalReceiptName(file.name);
      setRemoveMedicalReceipt(false);
    };
    reader.onerror = () => setError("Could not read the selected receipt.");
    reader.readAsDataURL(file);
  };

  const handleDatePhotoChange = (file: File | undefined) => {
    if (!file) return;
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Upload a JPG, PNG, or WebP outing photo.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Outing photo must be 4 MB or smaller.");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("Could not read the selected outing photo.");
        return;
      }
      setDatePhotoData(reader.result);
      setDatePhotoName(file.name);
      setRemoveDatePhoto(false);
    };
    reader.onerror = () => setError("Could not read the selected outing photo.");
    reader.readAsDataURL(file);
  };

  const handleSubCategoryChange = (nextSubId: string) => {
    setSubCategoryId(nextSubId);
    const sub = selectedCategory?.subCategories.find((s) => s.id === nextSubId);
    if (selectedCategory?.domain === "GYM" && sub) {
      if (sub.slug.includes("membership")) setGymSubType("MEMBERSHIP");
      else if (sub.slug.includes("gear") || sub.slug.includes("apparel"))
        setGymSubType("GEAR");
      else if (sub.slug.includes("supplement")) setGymSubType("SUPPLEMENT");
      else if (sub.slug.includes("vitamin")) setGymSubType("VITAMIN");
    }
  };

  const gymPresets =
    gymSubType === "GEAR"
      ? GYM_GEAR_PRESETS
      : gymSubType === "SUPPLEMENT"
        ? SUPPLEMENT_PRESETS
        : gymSubType === "VITAMIN"
          ? VITAMIN_PRESETS
          : [];

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const res = await upsertTransactionAction({
        id: initial?.id,
        categoryId,
        subCategoryId: subCategoryId || null,
        title,
        amountUsd: Number(amountUsd),
        occurredAt,
        notes: notes || null,
        paymentMethod: selectedCategory?.kind === "INCOME" ? paymentMethod || null : null,
        vacationTripId:
          selectedCategory?.domain === "VACATION" ? vacationTripId || null : null,
        gymName: selectedCategory?.domain === "GYM" ? gymName || null : null,
        gymSubType: selectedCategory?.domain === "GYM" ? gymSubType : null,
        itemName: selectedCategory?.domain === "GYM" ? itemName || null : null,
        tripName:
          selectedCategory?.domain === "VACATION"
            ? selectedVacationTrip?.name ?? (tripName || null)
            : null,
        venueName:
          selectedCategory?.domain === "VACATION" ||
          selectedCategory?.domain === "HEALTH" ||
          selectedCategory?.domain === "DATE"
            ? venueName || null
            : null,
        travelParty:
          selectedCategory?.domain === "VACATION"
            ? selectedVacationTrip?.travelParty ?? travelParty
            : null,
        healthFor: selectedCategory?.domain === "HEALTH" ? healthFor : null,
        personName:
          selectedCategory?.domain === "HEALTH" && healthFor === "OTHER"
            ? personName || null
            : null,
        facilityType:
          selectedCategory?.domain === "HEALTH" ? facilityType : null,
        medicalReceiptData:
          selectedCategory?.domain === "HEALTH"
            ? medicalReceiptData || null
            : null,
        medicalReceiptName:
          selectedCategory?.domain === "HEALTH" && medicalReceiptData
            ? medicalReceiptName
            : null,
        removeMedicalReceipt:
          selectedCategory?.domain === "HEALTH" && removeMedicalReceipt,
        datePhotoData:
          selectedCategory?.domain === "DATE" ? datePhotoData || null : null,
        datePhotoName:
          selectedCategory?.domain === "DATE" && datePhotoData
            ? datePhotoName
            : null,
        removeDatePhoto:
          selectedCategory?.domain === "DATE" && removeDatePhoto,
      });

      if (!res.ok) {
        setError(res.message);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }

      onClose();
    });
  };

  return (
    <>
      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="tx-category" className="block text-sm font-medium">
              {forcedIncome ? "Category" : "Main Category"} <span aria-hidden="true">*</span>
            </label>
            <select
              id="tx-category"
              name="categoryId"
              required
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setSubCategoryId("");
              }}
              className="pf-input"
            >
              {nonInvestmentCats.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} ({cat.kind})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tx-subcategory" className="block text-sm font-medium">
              {forcedIncome ? "Income Source" : "Sub-Category"}
            </label>
            <select
              id="tx-subcategory"
              name="subCategoryId"
              value={subCategoryId}
              onChange={(e) => handleSubCategoryChange(e.target.value)}
              className="pf-input"
            >
              <option value="">-- Optional --</option>
              {selectedCategory?.subCategories.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="tx-title" className="block text-sm font-medium">
            {forcedIncome
              ? "Income Title"
              : selectedCategory?.domain === "HEALTH"
                ? "Medical Description"
                : selectedCategory?.domain === "DATE"
                  ? "Outing / Activity"
                : "Title / Description"}{" "}
            <span aria-hidden="true">*</span>
          </label>
          <input
            id="tx-title"
            name="title"
            type="text"
            required
            placeholder={
              selectedCategory?.domain === "GYM"
                ? "e.g., Somlifitness monthly pass or Whey Protein"
                : selectedCategory?.domain === "VACATION"
                  ? "e.g., Dinner at Sunset Restaurant"
                  : selectedCategory?.domain === "HEALTH"
                    ? "e.g., General checkup or prescription"
                    : selectedCategory?.domain === "DATE"
                      ? "e.g., Coffee & dinner date"
                      : "e.g., Monthly salary"
            }
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="pf-input"
          />
          {fieldErrors.title?.[0] ? (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              Error: {fieldErrors.title[0]}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="tx-amount" className="block text-sm font-medium">
              {selectedCategory?.domain === "HEALTH"
                ? "Amount Paid (USD $)"
                : selectedCategory?.domain === "DATE"
                  ? "Outing Expense (USD $)"
                  : "Amount (USD $)"}{" "}
              <span aria-hidden="true">*</span>
            </label>
            <input
              id="tx-amount"
              name="amountUsd"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              required
              placeholder="0.00"
              value={amountUsd}
              onChange={(e) => setAmountUsd(e.target.value)}
              className="pf-input font-mono"
            />
            {fieldErrors.amountUsd?.[0] ? (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                Error: {fieldErrors.amountUsd[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tx-date" className="block text-sm font-medium">
              {selectedCategory?.domain === "HEALTH"
                ? "Medical Date"
                : selectedCategory?.domain === "DATE"
                  ? "Outing Date"
                  : "Date"}{" "}
              <span aria-hidden="true">*</span>
            </label>
            <input
              id="tx-date"
              name="occurredAt"
              type="date"
              required
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="pf-input"
            />
          </div>
        </div>

        {selectedCategory?.domain === "GYM" ? (
          <fieldset className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5">
            <legend className="px-1 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Gym &amp; Fitness Details
            </legend>
            <div className="space-y-1.5">
              <label htmlFor="tx-gym-subtype" className="block text-xs font-medium">
                Fitness Type
              </label>
              <select
                id="tx-gym-subtype"
                value={gymSubType}
                onChange={(e) => setGymSubType(e.target.value)}
                className="pf-input"
              >
                <option value="MEMBERSHIP">Gym Membership / Pass</option>
                <option value="GEAR">Gym Gear &amp; Apparel</option>
                <option value="SUPPLEMENT">Supplements (Protein, Creatine...)</option>
                <option value="VITAMIN">Vitamins (D3, Omega-3, Zinc...)</option>
                <option value="OTHER">Other Fitness</option>
              </select>
            </div>

            {gymSubType === "MEMBERSHIP" ? (
              <div className="space-y-1.5">
                <label htmlFor="tx-gym-name" className="block text-xs font-medium">
                  Gym Name (e.g., Somlifitness)
                </label>
                <input
                  id="tx-gym-name"
                  type="text"
                  list={gymListId}
                  placeholder="Somlifitness"
                  value={gymName}
                  onChange={(e) => setGymName(e.target.value)}
                  className="pf-input"
                />
                <datalist id={gymListId}>
                  <option value="Somlifitness" />
                  {knownGyms.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </div>
            ) : null}

            {gymSubType === "GEAR" ||
            gymSubType === "SUPPLEMENT" ||
            gymSubType === "VITAMIN" ? (
              <div className="space-y-1.5">
                <label htmlFor="tx-gym-item" className="block text-xs font-medium">
                  {gymSubType === "GEAR"
                    ? "Clothing / Gear Item"
                    : gymSubType === "SUPPLEMENT"
                      ? "Supplement Type"
                      : "Vitamin Type"}
                </label>
                <input
                  id="tx-gym-item"
                  type="text"
                  list={itemListId}
                  placeholder={
                    gymSubType === "GEAR"
                      ? "Training Shoes, Shorts, Lifting Straps..."
                      : gymSubType === "SUPPLEMENT"
                        ? "Whey Protein, Creatine Monohydrate..."
                        : "Vitamin D3 + K2, Omega-3, Magnesium..."
                  }
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="pf-input"
                />
                <datalist id={itemListId}>
                  {gymPresets.map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>
              </div>
            ) : null}
          </fieldset>
        ) : null}

        {selectedCategory?.domain === "VACATION" ? (
          <fieldset className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
            <legend className="px-1 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Vacation Details
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {vacationTrips.length > 0 && !defaultVacationTripId ? (
                <div className="space-y-1.5">
                  <label htmlFor="tx-vacation-trip" className="block text-xs font-medium">
                    Link to Trip
                  </label>
                  <select
                    id="tx-vacation-trip"
                    value={vacationTripId}
                    onChange={(event) => {
                      const nextId = event.target.value;
                      const nextTrip = vacationTrips.find((trip) => trip.id === nextId);
                      setVacationTripId(nextId);
                      setTripName(nextTrip?.name ?? "");
                      setTravelParty(nextTrip?.travelParty ?? "SOLO");
                    }}
                    className="pf-input"
                  >
                    <option value="">Unlinked expense</option>
                    {vacationTrips.map((trip) => (
                      <option key={trip.id} value={trip.id}>
                        {trip.name} · {trip.destination}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              {vacationTripId ? (
                <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface)]/70 px-3 py-2.5 text-sm">
                  <p className="text-xs font-medium text-[var(--muted)]">Trip</p>
                  <p className="mt-1 font-semibold">
                    {selectedVacationTrip?.name ?? tripName ?? "Linked trip"}
                  </p>
                  {selectedVacationTrip?.destination ? (
                    <p className="text-xs text-[var(--muted)]">
                      {selectedVacationTrip.destination}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label htmlFor="tx-trip-name" className="block text-xs font-medium">
                    Trip Name
                  </label>
                  <input
                    id="tx-trip-name"
                    type="text"
                    maxLength={100}
                    placeholder="e.g., Zanzibar Holiday"
                    value={tripName}
                    onChange={(e) => setTripName(e.target.value)}
                    className="pf-input"
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <label htmlFor="tx-vac-venue" className="block text-xs font-medium">
                  Restaurant / Place Visited
                </label>
                <input
                  id="tx-vac-venue"
                  type="text"
                  placeholder="e.g., The Rock Restaurant"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  className="pf-input"
                />
              </div>
            </div>

            {vacationTripId ? (
              <p className="text-xs text-[var(--muted)]">
                Travelers: {selectedVacationTrip?.travelParty === "GROUP"
                  ? "Group / Family (3+)"
                  : selectedVacationTrip?.travelParty === "TWO_PEOPLE"
                    ? "2 people"
                    : "Solo"}
              </p>
            ) : (
              <div className="space-y-1.5">
                <span className="block text-xs font-medium">Who is traveling?</span>
                <div className="flex flex-wrap gap-3">
                  {[
                    { id: "SOLO", label: "Solo (1 Person)" },
                    { id: "TWO_PEOPLE", label: "2 People (Together)" },
                    { id: "GROUP", label: "Group / Family (3+)" },
                  ].map((option) => (
                    <label key={option.id} className="inline-flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="travelParty"
                        value={option.id}
                        checked={travelParty === option.id}
                        onChange={() => setTravelParty(option.id)}
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </fieldset>
        ) : null}

        {selectedCategory?.domain === "HEALTH" ? (
          <fieldset className="space-y-3 rounded-xl border border-red-500/30 bg-red-500/5 p-3.5">
            <legend className="px-1 text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
              Health &amp; Medical Details
            </legend>
            <div className="space-y-1.5">
              <span className="block text-xs font-medium">Expense For</span>
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="healthFor"
                    value="SELF"
                    checked={healthFor === "SELF"}
                    onChange={() => setHealthFor("SELF")}
                  />
                  <span>Myself (Personal)</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="healthFor"
                    value="OTHER"
                    checked={healthFor === "OTHER"}
                    onChange={() => setHealthFor("OTHER")}
                  />
                  <span>Someone Else (I paid for)</span>
                </label>
              </div>
            </div>

            {healthFor === "OTHER" ? (
              <div className="space-y-1.5">
                <label htmlFor="tx-health-person" className="block text-xs font-medium">
                  Person Name / Relation
                </label>
                <input
                  id="tx-health-person"
                  type="text"
                  placeholder="e.g., Mother, Brother, Friend"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  className="pf-input"
                />
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="tx-hospital-name" className="block text-xs font-medium">
                  Hospital / Clinic Name
                </label>
                <input
                  id="tx-hospital-name"
                  type="text"
                  placeholder="e.g., Digfer / Erdogan Hospital"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  className="pf-input"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="tx-facility-type" className="block text-xs font-medium">
                  Hospital / Facility Type
                </label>
                <select
                  id="tx-facility-type"
                  value={facilityType}
                  onChange={(e) => setFacilityType(e.target.value)}
                  className="pf-input"
                >
                  <option value="HOSPITAL">General Hospital</option>
                  <option value="CLINIC">Specialist Clinic</option>
                  <option value="PHARMACY">Pharmacy</option>
                  <option value="LAB">Diagnostic Lab</option>
                  <option value="DENTAL">Dental Clinic</option>
                  <option value="OPTICAL">Optical / Eye Clinic</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={medicalReceiptInputId} className="block text-xs font-medium">
                Receipt / Attachment
              </label>
              {initial?.medicalReceiptName &&
              !medicalReceiptData &&
              !removeMedicalReceipt ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <a
                    href={`/api/transactions/${initial.id}/receipt`}
                    download
                    className="font-medium text-emerald-700 underline dark:text-emerald-300"
                  >
                    {initial.medicalReceiptName}
                  </a>
                  <button
                    type="button"
                    onClick={() => setRemoveMedicalReceipt(true)}
                    className="text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                  >
                    Remove
                  </button>
                </div>
              ) : null}
              {removeMedicalReceipt ? (
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <span>Current receipt will be removed.</span>
                  <button
                    type="button"
                    onClick={() => setRemoveMedicalReceipt(false)}
                    className="font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
                  >
                    Undo
                  </button>
                </div>
              ) : null}
              {medicalReceiptName ? (
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <span className="truncate">{medicalReceiptName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMedicalReceiptData("");
                      setMedicalReceiptName("");
                    }}
                    className="shrink-0 font-semibold text-red-600 hover:underline dark:text-red-400"
                  >
                    Clear
                  </button>
                </div>
              ) : null}
              <input
                id={medicalReceiptInputId}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  handleMedicalReceiptChange(event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
                className="pf-input text-sm"
              />
              <p className="text-[11px] text-[var(--muted)]">
                PDF, JPG, PNG, or WebP · up to 4 MB
              </p>
            </div>
          </fieldset>
        ) : null}

        {selectedCategory?.domain === "DATE" ? (
          <fieldset className="space-y-3 rounded-xl border border-pink-500/30 bg-pink-500/5 p-3.5">
            <legend className="px-1 text-xs font-bold uppercase tracking-wider text-pink-700 dark:text-pink-300">
              Date Details
            </legend>
            <div className="space-y-1.5">
              <label htmlFor="tx-date-venue" className="block text-xs font-medium">
                Location / Restaurant / Venue
              </label>
              <input
                id="tx-date-venue"
                type="text"
                placeholder="e.g., Beydan Coffee, Jazeera Beach Restaurant"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                className="pf-input"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={datePhotoInputId} className="block text-xs font-medium">
                Photo / Memory
              </label>
              {initial?.datePhotoName && !datePhotoData && !removeDatePhoto ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <a
                    href={`/api/transactions/${initial.id}/date-photo`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-emerald-700 underline dark:text-emerald-300"
                  >
                    {initial.datePhotoName}
                  </a>
                  <button
                    type="button"
                    onClick={() => setRemoveDatePhoto(true)}
                    className="text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                  >
                    Remove
                  </button>
                </div>
              ) : null}
              {removeDatePhoto ? (
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <span>Current photo will be removed.</span>
                  <button
                    type="button"
                    onClick={() => setRemoveDatePhoto(false)}
                    className="font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
                  >
                    Undo
                  </button>
                </div>
              ) : null}
              {datePhotoName ? (
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <span className="truncate">{datePhotoName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDatePhotoData("");
                      setDatePhotoName("");
                    }}
                    className="shrink-0 font-semibold text-red-600 hover:underline dark:text-red-400"
                  >
                    Clear
                  </button>
                </div>
              ) : null}
              <input
                id={datePhotoInputId}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  handleDatePhotoChange(event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
                className="pf-input text-sm"
              />
              <p className="text-[11px] text-[var(--muted)]">
                JPG, PNG, or WebP · up to 4 MB
              </p>
            </div>
          </fieldset>
        ) : null}

        <div className="space-y-4">
          {selectedCategory?.kind === "INCOME" ? (
            <div className="space-y-1.5">
              <label htmlFor="tx-payment-method" className="block text-sm font-medium">
                Payment Method
              </label>
              <input
                id="tx-payment-method"
                type="text"
                maxLength={40}
                placeholder="e.g., Bank transfer, Cash, PayPal"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="pf-input"
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="tx-notes" className="block text-sm font-medium">
              {forcedIncome
                ? "Description"
                : selectedCategory?.domain === "HEALTH"
                  ? "Additional Notes"
                  : selectedCategory?.domain === "DATE"
                    ? "Memory / Notes"
                  : "Notes"}{" "}
              {selectedSub ? `(${selectedSub.name})` : ""}
            </label>
            <textarea
              id="tx-notes"
              name="notes"
              rows={2}
              placeholder="Optional extra details..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="pf-input min-h-20"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="pf-btn-primary min-h-10 rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-60"
          >
            {isPending
              ? "Saving..."
              : initial
                ? "Save changes"
                : forcedIncome
                  ? "Record Income"
                  : "Save transaction"}
          </button>
        </div>
      </form>
    </>
  );
}

export function TransactionModal({
  open,
  onClose,
  categories,
  defaultDomain,
  knownGyms = [],
  vacationTrips = [],
  defaultVacationTripId,
  initial = null,
}: TransactionModalProps) {
  const nonInvestmentCats = useMemo(
    () =>
      defaultDomain === "INCOME"
        ? categories.filter((c) => c.kind === "INCOME")
        : categories.filter((c) => c.domain !== "INVESTMENT"),
    [categories, defaultDomain]
  );

  const defaultCatId = useMemo(() => {
    if (initial?.categoryId) return initial.categoryId;
    if (defaultDomain) {
      const match = nonInvestmentCats.find((c) => c.domain === defaultDomain);
      if (match) return match.id;
    }
    return nonInvestmentCats[0]?.id ?? "";
  }, [initial, defaultDomain, nonInvestmentCats]);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={initial ? "Edit Transaction" : defaultDomain === "INCOME" ? "Add Income" : "Add Transaction"}
      subtitle={
        defaultDomain === "INCOME"
          ? "Record an income source and its payment details."
          : "Record income or expenses in USD with category-specific details."
      }
    >
      {open ? (
        <TransactionModalForm
          key={initial?.id ?? `new-${defaultCatId}`}
          onClose={onClose}
          nonInvestmentCats={nonInvestmentCats}
          defaultCatId={defaultCatId}
          knownGyms={knownGyms}
          vacationTrips={vacationTrips}
          defaultVacationTripId={defaultVacationTripId}
          forcedIncome={defaultDomain === "INCOME"}
          initial={initial}
        />
      ) : null}
    </ModalDialog>
  );
}
