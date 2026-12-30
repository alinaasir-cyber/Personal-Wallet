"use server";

import { revalidatePath } from "next/cache";
import { ActionResult, AppActionError, handleActionError, ok } from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { forexCertificateSchema } from "@/lib/forex-validations";
import { prisma } from "@/lib/prisma";

export async function createForexCertificateAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = forexCertificateSchema.parse(input);
    const issuedAt = new Date(`${parsed.issuedAt.slice(0, 10)}T12:00:00.000Z`);

    const created = await prisma.forexCertificate.create({
      data: {
        userId: user.id,
        certificateNo: parsed.certificateNo,
        certType: parsed.certType,
        issuedAt,
        issuedBy: parsed.issuedBy,
        title: parsed.title || null,
        imageData: parsed.imageData,
      },
      select: { id: true },
    });

    revalidatePath("/forex/certificates");
    return ok({ id: created.id }, "Certificate added to your gallery.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteForexCertificateAction(
  certId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexCertificate.findFirst({
      where: { id: certId, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppActionError("Certificate not found.", "NOT_FOUND");
    }

    await prisma.forexCertificate.delete({ where: { id: existing.id } });
    revalidatePath("/forex/certificates");
    return ok(undefined, "Certificate deleted.");
  } catch (error) {
    return handleActionError(error);
  }
}
