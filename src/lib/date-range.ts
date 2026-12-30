export type PeriodMode = "month" | "year" | "all" | "custom";

export interface DateFilterParams {
  period?: string;
  year?: string;
  month?: string;
  from?: string;
  to?: string;
}

export interface ResolvedDateFilter {
  period: PeriodMode;
  year: number;
  month: string;
  from: string;
  to: string;
  startDate?: Date;
  endDate?: Date;
  label: string;
}

export function resolveDateFilter(params: DateFilterParams): ResolvedDateFilter {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = `${currentYear}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const periodRaw = params.period;
  const period: PeriodMode =
    periodRaw === "month" || periodRaw === "year" || periodRaw === "all" || periodRaw === "custom"
      ? periodRaw
      : "all";

  const parsedYear = Number(params.year);
  const year =
    Number.isInteger(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100
      ? parsedYear
      : currentYear;

  const month =
    params.month && /^\d{4}-\d{2}$/.test(params.month) ? params.month : currentMonth;

  const from = params.from ?? "";
  const to = params.to ?? "";

  if (period === "month") {
    const [yStr, mStr] = month.split("-");
    const y = Number(yStr);
    const m = Number(mStr);
    const startDate = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));
    const label = new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(startDate);
    return { period, year: y, month, from, to, startDate, endDate, label };
  }

  if (period === "year") {
    const startDate = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
    return { period, year, month, from, to, startDate, endDate, label: `Year ${year}` };
  }

  if (period === "custom" && (from || to)) {
    const startDate = from ? new Date(`${from}T00:00:00.000Z`) : undefined;
    const endDate = to ? new Date(`${to}T23:59:59.999Z`) : undefined;
    const validStart = startDate && !Number.isNaN(startDate.getTime()) ? startDate : undefined;
    const validEnd = endDate && !Number.isNaN(endDate.getTime()) ? endDate : undefined;
    const label = `${from || "Start"} to ${to || "Present"}`;
    return {
      period,
      year,
      month,
      from,
      to,
      startDate: validStart,
      endDate: validEnd,
      label,
    };
  }

  return {
    period: "all",
    year,
    month,
    from,
    to,
    label: "All-Time (Lifetime)",
  };
}
