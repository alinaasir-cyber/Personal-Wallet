import { ForexEconomicCalendarClient } from "@/components/forex/ForexEconomicCalendarClient";
import { requireUser } from "@/lib/auth";

export default async function ForexEconomicCalendarPage() {
  await requireUser();
  const sessionDateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date());

  return <ForexEconomicCalendarClient sessionDateLabel={sessionDateLabel} />;
}
