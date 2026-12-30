import { ForexJournalClient } from "@/components/forex/ForexJournalClient";
import { requireUser } from "@/lib/auth";
import { getForexTradesAndConfig } from "@/lib/forex-queries";

export default async function ForexJournalPage() {
  const user = await requireUser();
  const sessionDateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date());
  const { trades, pairs, checklists, accounts } = await getForexTradesAndConfig(
    user.id
  );

  return (
    <ForexJournalClient
      sessionDateLabel={sessionDateLabel}
      trades={trades}
      pairs={pairs}
      checklists={checklists}
      accounts={accounts}
    />
  );
}
