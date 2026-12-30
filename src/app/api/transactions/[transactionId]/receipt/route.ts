import { Buffer } from "node:buffer";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const RECEIPT_DATA_URL =
  /^data:(application\/pdf|image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ transactionId: string }> }
) {
  const user = await requireUser();
  const { transactionId } = await params;
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId: user.id },
    select: {
      medicalReceiptData: true,
      medicalReceiptName: true,
      category: { select: { domain: true } },
    },
  });

  if (
    !transaction ||
    transaction.category.domain !== "HEALTH" ||
    !transaction.medicalReceiptData ||
    !transaction.medicalReceiptName
  ) {
    return new Response("Receipt not found.", { status: 404 });
  }

  const match = RECEIPT_DATA_URL.exec(transaction.medicalReceiptData);
  if (!match) {
    return new Response("Receipt not found.", { status: 404 });
  }

  const safeName = transaction.medicalReceiptName.replace(/[\r\n"]/g, "_");
  const fallbackName = safeName.replace(/[^\x20-\x7E]/g, "_").replace(/\\/g, "_");
  const encodedName = encodeURIComponent(safeName).replace(
    /[!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
  const content = new Uint8Array(Buffer.from(match[2], "base64"));

  return new Response(content, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`,
      "Content-Length": String(content.byteLength),
      "Content-Type": match[1],
      "X-Content-Type-Options": "nosniff",
    },
  });
}
