"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus } from "lucide-react";
import { upsertVacationTripAction } from "@/actions/vacation-trips";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { toDateInputValue } from "@/lib/format";

export interface VacationTripFormData {
  id: string;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  budgetUsd: number | null;
  travelParty: "SOLO" | "TWO_PEOPLE" | "GROUP";
}

function TripForm({
  trip,
  onClose,
}: {
  trip: VacationTripFormData | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(trip?.name ?? "");
  const [destination, setDestination] = useState(trip?.destination ?? "");
  const [startDate, setStartDate] = useState(
    trip ? toDateInputValue(trip.startDate) : toDateInputValue()
  );
  const [endDate, setEndDate] = useState(
    trip ? toDateInputValue(trip.endDate) : toDateInputValue()
  );
  const [budgetUsd, setBudgetUsd] = useState(
    trip?.budgetUsd === null || trip?.budgetUsd === undefined
      ? ""
      : String(trip.budgetUsd)
  );
  const [travelParty, setTravelParty] = useState<
    VacationTripFormData["travelParty"]
  >(trip?.travelParty ?? "SOLO");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = await upsertVacationTripAction({
        id: trip?.id,
        name,
        destination,
        startDate,
        endDate,
        budgetUsd: budgetUsd === "" ? null : Number(budgetUsd),
        travelParty,
      });

      if (!result.ok) {
        setError(result.message);
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }

      onClose();
    });
  };

  return (
    <>
      {error ? (
        <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="trip-name" className="block text-sm font-medium">
              Trip Name
            </label>
            <input
              id="trip-name"
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g., Summer family trip"
              className="pf-input"
            />
            {fieldErrors.name?.[0] ? (
              <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.name[0]}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="trip-destination" className="block text-sm font-medium">
              Destination
            </label>
            <input
              id="trip-destination"
              required
              maxLength={120}
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              placeholder="City, country, or region"
              className="pf-input"
            />
            {fieldErrors.destination?.[0] ? (
              <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.destination[0]}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="trip-start" className="block text-sm font-medium">
              Start Date
            </label>
            <input
              id="trip-start"
              type="date"
              required
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="pf-input"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="trip-end" className="block text-sm font-medium">
              End Date
            </label>
            <input
              id="trip-end"
              type="date"
              required
              min={startDate}
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="pf-input"
            />
            {fieldErrors.endDate?.[0] ? (
              <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.endDate[0]}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="trip-budget" className="block text-sm font-medium">
              Trip Budget (USD)
            </label>
            <input
              id="trip-budget"
              type="number"
              min="0"
              max="100000000"
              step="0.01"
              inputMode="decimal"
              value={budgetUsd}
              onChange={(event) => setBudgetUsd(event.target.value)}
              placeholder="Optional"
              className="pf-input"
            />
            {fieldErrors.budgetUsd?.[0] ? (
              <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.budgetUsd[0]}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="trip-party" className="block text-sm font-medium">
              Travelers
            </label>
            <select
              id="trip-party"
              value={travelParty}
              onChange={(event) => {
                const nextParty = event.target.value;
                if (
                  nextParty === "SOLO" ||
                  nextParty === "TWO_PEOPLE" ||
                  nextParty === "GROUP"
                ) {
                  setTravelParty(nextParty);
                }
              }}
              className="pf-input"
            >
              <option value="SOLO">Solo (1 person)</option>
              <option value="TWO_PEOPLE">2 people</option>
              <option value="GROUP">Group / Family (3+)</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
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
            {isPending ? "Saving..." : trip ? "Save Trip" : "Create Trip"}
          </button>
        </div>
      </form>
    </>
  );
}

export function VacationTripFormButton({
  trip = null,
  label,
}: {
  trip?: VacationTripFormData | null;
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pf-btn-primary inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
      >
        {trip ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        {label ?? (trip ? "Edit Trip" : "Add Trip")}
      </button>
      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title={trip ? "Edit Trip" : "Add Trip"}
        subtitle="Plan your destination, travel dates, group, and budget."
      >
        {open ? <TripForm trip={trip} onClose={() => setOpen(false)} /> : null}
      </ModalDialog>
    </>
  );
}
