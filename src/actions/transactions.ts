"use server";

import { revalidatePath } from "next/cache";
import { ActionResult, AppActionError, handleActionError, ok } from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/validations";

function revalidateTransactionViews(...tripIds: (string | null | undefined)[]) {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/income");
  revalidatePath("/gym");
  revalidatePath("/vacation");
  revalidatePath("/health");
  revalidatePath("/date");
  revalidatePath("/investments");
  for (const tripId of new Set(tripIds)) {
    if (tripId) revalidatePath(`/vacation/${tripId}`);
  }
}

export async function upsertTransactionAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = transactionSchema.parse(input);

    const category = await prisma.category.findFirst({
      where: { id: parsed.categoryId, userId: user.id },
      select: { id: true, kind: true, domain: true },
    });

    if (!category) {
      throw new AppActionError("Selected category was not found.", "NOT_FOUND");
    }

    let validSubCategoryId: string | null = null;
    if (parsed.subCategoryId) {
      const sub = await prisma.subCategory.findFirst({
        where: {
          id: parsed.subCategoryId,
          categoryId: category.id,
          userId: user.id,
        },
        select: { id: true },
      });
      if (!sub) {
        throw new AppActionError(
          "Selected sub-category does not match this category.",
          "VALIDATION"
        );
      }
      validSubCategoryId = sub.id;
    }

    const occurredAt = new Date(`${parsed.occurredAt.slice(0, 10)}T12:00:00.000Z`);

    const isGym = category.domain === "GYM";
    const isVacation = category.domain === "VACATION";
    const isHealth = category.domain === "HEALTH";
    const isDate = category.domain === "DATE";
    let linkedVacationTrip: { id: string; name: string; travelParty: string } | null = null;
    if (parsed.vacationTripId) {
      if (!isVacation) {
        throw new AppActionError(
          "A trip can only be linked to a Vacation expense.",
          "VALIDATION"
        );
      }
      linkedVacationTrip = await prisma.vacationTrip.findFirst({
        where: { id: parsed.vacationTripId, userId: user.id },
        select: { id: true, name: true, travelParty: true },
      });
      if (!linkedVacationTrip) {
        throw new AppActionError("Selected trip was not found.", "NOT_FOUND");
      }
    }

    const dataPayload = {
      userId: user.id,
      categoryId: category.id,
      subCategoryId: validSubCategoryId,
      kind: category.kind,
      title: parsed.title,
      amountUsd: parsed.amountUsd,
      occurredAt,
      notes: parsed.notes || null,
      paymentMethod: category.kind === "INCOME" ? parsed.paymentMethod || null : null,
      gymName: isGym ? parsed.gymName || null : null,
      gymSubType: isGym ? parsed.gymSubType || null : null,
      itemName: isGym ? parsed.itemName || null : null,
      tripName: isVacation
        ? linkedVacationTrip?.name ?? (parsed.tripName || null)
        : null,
      vacationTripId: isVacation ? linkedVacationTrip?.id ?? null : null,
      venueName:
        isVacation || isHealth || isDate ? parsed.venueName || null : null,
      travelParty: isVacation
        ? linkedVacationTrip?.travelParty ?? parsed.travelParty ?? "SOLO"
        : null,
      healthFor: isHealth ? parsed.healthFor || "SELF" : null,
      personName:
        isHealth && parsed.healthFor === "OTHER" ? parsed.personName || null : null,
      facilityType: isHealth ? parsed.facilityType || "HOSPITAL" : null,
    };

    if (parsed.id) {
      const existing = await prisma.transaction.findFirst({
        where: { id: parsed.id, userId: user.id },
        select: {
          id: true,
          vacationTripId: true,
          medicalReceiptData: true,
          medicalReceiptName: true,
          datePhotoData: true,
          datePhotoName: true,
        },
      });
      if (!existing) {
        throw new AppActionError("Transaction not found.", "NOT_FOUND");
      }

      const keepExistingReceipt =
        isHealth && !parsed.medicalReceiptData && !parsed.removeMedicalReceipt;
      const keepExistingDatePhoto =
        isDate && !parsed.datePhotoData && !parsed.removeDatePhoto;
      const updated = await prisma.transaction.update({
        where: { id: existing.id },
        data: {
          ...dataPayload,
          medicalReceiptData: isHealth
            ? parsed.medicalReceiptData ??
              (keepExistingReceipt ? existing.medicalReceiptData : null)
            : null,
          medicalReceiptName: isHealth
            ? parsed.medicalReceiptData
              ? parsed.medicalReceiptName ?? null
              : keepExistingReceipt
                ? existing.medicalReceiptName
                : null
            : null,
          datePhotoData: isDate
            ? parsed.datePhotoData ??
              (keepExistingDatePhoto ? existing.datePhotoData : null)
            : null,
          datePhotoName: isDate
            ? parsed.datePhotoData
              ? parsed.datePhotoName ?? null
              : keepExistingDatePhoto
                ? existing.datePhotoName
                : null
            : null,
        },
        select: { id: true, vacationTripId: true },
      });
      revalidateTransactionViews(existing.vacationTripId, updated.vacationTripId);
      return ok({ id: updated.id }, "Transaction updated.");
    }

    const created = await prisma.transaction.create({
      data: {
        ...dataPayload,
        medicalReceiptData:
          isHealth && parsed.medicalReceiptData
            ? parsed.medicalReceiptData
            : null,
        medicalReceiptName:
          isHealth && parsed.medicalReceiptData
            ? parsed.medicalReceiptName ?? null
            : null,
        datePhotoData:
          isDate && parsed.datePhotoData ? parsed.datePhotoData : null,
        datePhotoName:
          isDate && parsed.datePhotoData ? parsed.datePhotoName ?? null : null,
      },
      select: { id: true, vacationTripId: true },
    });

    revalidateTransactionViews(created.vacationTripId);
    return ok({ id: created.id }, "Transaction saved.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteTransactionAction(
  transactionId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();

    const existing = await prisma.transaction.findFirst({
      where: { id: transactionId, userId: user.id },
      select: { id: true, vacationTripId: true },
    });

    if (!existing) {
      throw new AppActionError("Transaction not found.", "NOT_FOUND");
    }

    await prisma.transaction.delete({ where: { id: existing.id } });
    revalidateTransactionViews(existing.vacationTripId);
    return ok(undefined, "Transaction deleted.");
  } catch (error) {
    return handleActionError(error);
  }
}
