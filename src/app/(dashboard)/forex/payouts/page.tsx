import { ForexPayoutDashboardClient } from "@/components/forex/ForexPayoutDashboardClient";
import { requireUser } from "@/lib/auth";
import { getForexPayouts } from "@/lib/forex-queries";

export default async function ForexPayoutsDashboardPage() {
  const user = await requireUser();
  const payouts = await getForexPayouts(user.id);
  const sessionDateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date());

  return (
    <ForexPayoutDashboardClient
      payouts={payouts}
      sessionDateLabel={sessionDateLabel}
    />
  );
}
