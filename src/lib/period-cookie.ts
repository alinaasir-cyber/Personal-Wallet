import { cookies } from "next/headers";
import {
  DateFilterParams,
  PeriodMode,
  ResolvedDateFilter,
  resolveDateFilter,
} from "@/lib/date-range";

export const PERIOD_COOKIE_NAME = "pf_period_pref";

export interface StoredPeriodPref {
  period: PeriodMode;
  year?: string;
  month?: string;
  from?: string;
  to?: string;
}

export async function getStoredPeriodPref(): Promise<StoredPeriodPref> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(PERIOD_COOKIE_NAME)?.value;
  if (!raw) return { period: "all" };

  try {
    const parsed = JSON.parse(raw) as StoredPeriodPref;
    if (
      parsed.period === "all" ||
      parsed.period === "year" ||
      parsed.period === "month" ||
      parsed.period === "custom"
    ) {
      return parsed;
    }
  } catch {
    // Ignore malformed cookie
  }
  return { period: "all" };
}

/**
 * Resolves active date filter: explicit URL searchParams take priority,
 * falling back to the user's saved Settings preference cookie.
 */
export async function getActiveDateFilter(
  params: DateFilterParams
): Promise<ResolvedDateFilter> {
  if (params.period) {
    return resolveDateFilter(params);
  }
  const stored = await getStoredPeriodPref();
  return resolveDateFilter({
    period: stored.period,
    year: stored.year,
    month: stored.month,
    from: stored.from,
    to: stored.to,
  });
}
