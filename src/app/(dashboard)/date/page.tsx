import { DateOutingsDashboard } from "@/components/finance/DateOutingsDashboard";
import type { DatePageView } from "@/components/finance/DateOutingsDashboard";
import { requireUser } from "@/lib/auth";
import type { DateFilterParams } from "@/lib/date-range";
import { getActiveDateFilter } from "@/lib/period-cookie";
import { getFilteredTransactions, getUserCategoriesAndMeta } from "@/lib/queries";

const DATE_VIEWS: DatePageView[] = [
  "all",
  "upcoming",
  "venues",
  "completed",
  "calendar",
  "expenses",
  "memories",
];

export default async function DatePage({
  searchParams,
}: {
  searchParams: Promise<DateFilterParams & { view?: string; month?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const filter = await getActiveDateFilter(params);
  const view = DATE_VIEWS.find((candidate) => candidate === params.view) ?? "all";

  const [{ categories, knownGyms }, outings] = await Promise.all([
    getUserCategoriesAndMeta(user.id),
    getFilteredTransactions(user.id, filter, { domain: "DATE" }),
  ]);

  return (
    <DateOutingsDashboard
      view={view}
      filterLabel={filter.label}
      monthParam={params.month}
      categories={categories}
      knownGyms={knownGyms}
      outings={outings}
    />
  );
}
