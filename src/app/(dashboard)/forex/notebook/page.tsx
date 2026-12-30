import {
  ForexNotebookClient,
  SerializedForexNote,
} from "@/components/forex/ForexNotebookClient";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ForexNotebookPage() {
  const user = await requireUser();
  const sessionDateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date());
  const raw = await prisma.forexNote.findMany({
    where: { userId: user.id },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
  });

  const notes: SerializedForexNote[] = raw.map((n) => ({
    id: n.id,
    title: n.title,
    contentHtml: n.contentHtml,
    color: (n.color as SerializedForexNote["color"]) || "teal",
    pinned: n.pinned,
    updatedAt: n.updatedAt.toISOString(),
  }));

  return (
    <ForexNotebookClient
      notes={notes}
      sessionDateLabel={sessionDateLabel}
    />
  );
}
