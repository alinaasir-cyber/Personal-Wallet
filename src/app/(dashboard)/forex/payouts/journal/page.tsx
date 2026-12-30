import { ForexPayoutJournalClient } from "@/components/forex/ForexPayoutJournalClient";
import { requireUser } from "@/lib/auth";
import {
  getForexAccountsWithStats,
  getForexPayouts,
} from "@/lib/forex-queries";

export default async function ForexPayoutJournalPage() {
  const user = await requireUser();
  const [payouts, accounts] = await Promise.all([
    getForexPayouts(user.id),
    getForexAccountsWithStats(user.id),
  ]);

  return <ForexPayoutJournalClient payouts={payouts} accounts={accounts} />;
}
