import { ForexAccountsClient } from "@/components/forex/ForexAccountsClient";
import { requireUser } from "@/lib/auth";
import {
  getForexAccountOverviewTrades,
  getForexAccountsWithStats,
  getForexPayouts,
} from "@/lib/forex-queries";

export default async function ForexAccountsPage() {
  const user = await requireUser();
  const [accounts, overviewTrades, payouts] = await Promise.all([
    getForexAccountsWithStats(user.id),
    getForexAccountOverviewTrades(user.id),
    getForexPayouts(user.id),
  ]);
  const now = new Date();
  const sessionDateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(now);

  return (
    <ForexAccountsClient
      accounts={accounts}
      overviewTrades={overviewTrades}
      payouts={payouts}
      nowIso={now.toISOString()}
      sessionDateLabel={sessionDateLabel}
    />
  );
}
