"use server";

import { revalidatePath } from "next/cache";
import {
  ActionResult,
  AppActionError,
  handleActionError,
  ok,
} from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { vacationTripSchema } from "@/lib/validations";

function revalidateVacationPages(tripId?: string) {
  revalidatePath("/vacation");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  if (tripId) revalidatePath(`/vacation/${tripId}`);
}

export async function upsertVacationTripAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = vacationTripSchema.parse(input);
    const startDate = new Date(`${parsed.startDate}T12:00:00.000Z`);
    const endDate = new Date(`${parsed.endDate}T12:00:00.000Z`);
    const data = {
      name: parsed.name,
      destination: parsed.destination,
      startDate,
      endDate,
      budgetUsd: parsed.budgetUsd,
      travelParty: parsed.travelParty,
    };

    if (!parsed.id) {
      const trip = await prisma.vacationTrip.create({
        data: { ...data, userId: user.id },
        select: { id: true },
      });
      revalidateVacationPages(trip.id);
      return ok({ id: trip.id }, "Trip created.");
    }

    const existing = await prisma.vacationTrip.findFirst({
      where: { id: parsed.id, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppActionError("Trip not found.", "NOT_FOUND");
    }

    const trip = await prisma.$transaction(async (tx) => {
      const updated = await tx.vacationTrip.update({
        where: { id: existing.id },
        data,
        select: { id: true },
      });
      await tx.transaction.updateMany({
        where: { userId: user.id, vacationTripId: existing.id },
        data: { tripName: parsed.name, travelParty: parsed.travelParty },
      });
      return updated;
    });

    revalidateVacationPages(trip.id);
    return ok({ id: trip.id }, "Trip updated.");
  } catch (error) {
    return handleActionError(error);
  }
}
