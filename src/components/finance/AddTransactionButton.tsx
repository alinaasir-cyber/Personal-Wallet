"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { TransactionModal } from "@/components/finance/TransactionModal";
import type {
  CategoryOption,
  VacationTripOption,
} from "@/components/finance/TransactionModal";

interface AddTransactionButtonProps {
  categories: CategoryOption[];
  defaultDomain?: CategoryOption["domain"];
  knownGyms?: string[];
  vacationTrips?: VacationTripOption[];
  defaultVacationTripId?: string;
  label?: string;
}

export function AddTransactionButton({
  categories,
  defaultDomain,
  knownGyms = [],
  vacationTrips = [],
  defaultVacationTripId,
  label = "Add Transaction",
}: AddTransactionButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pf-btn-primary inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold shadow-sm"
      >
        <Plus className="h-4 w-4" />
        <span>{label}</span>
      </button>

      <TransactionModal
        open={open}
        onClose={() => setOpen(false)}
        categories={categories}
        defaultDomain={defaultDomain}
        knownGyms={knownGyms}
        vacationTrips={vacationTrips}
        defaultVacationTripId={defaultVacationTripId}
      />
    </>
  );
}
