"use server";

import { revalidatePath } from "next/cache";
import { ActionResult, AppActionError, handleActionError, ok } from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { forexNoteSchema } from "@/lib/forex-validations";
import { prisma } from "@/lib/prisma";

export async function upsertForexNoteAction(
  input: unknown
): Promise<ActionResult<{ id: string; updatedAt: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = forexNoteSchema.parse(input);

    if (parsed.id) {
      const existing = await prisma.forexNote.findFirst({
        where: { id: parsed.id, userId: user.id },
        select: { id: true },
      });
      if (!existing) {
        throw new AppActionError("Note not found.", "NOT_FOUND");
      }

      const updated = await prisma.forexNote.update({
        where: { id: existing.id },
        data: {
          title: parsed.title,
          contentHtml: parsed.contentHtml,
          color: parsed.color,
          ...(parsed.pinned !== undefined ? { pinned: parsed.pinned } : {}),
        },
        select: { id: true, updatedAt: true },
      });

      revalidatePath("/forex/notebook");
      return ok(
        { id: updated.id, updatedAt: updated.updatedAt.toISOString() },
        "Note saved."
      );
    }

    const created = await prisma.forexNote.create({
      data: {
        userId: user.id,
        title: parsed.title,
        contentHtml: parsed.contentHtml,
        color: parsed.color,
        pinned: parsed.pinned ?? false,
      },
      select: { id: true, updatedAt: true },
    });

    revalidatePath("/forex/notebook");
    return ok(
      { id: created.id, updatedAt: created.updatedAt.toISOString() },
      "Note created."
    );
  } catch (error) {
    return handleActionError(error);
  }
}

export async function toggleForexNotePinAction(
  noteId: string
): Promise<ActionResult<{ pinned: boolean }>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexNote.findFirst({
      where: { id: noteId, userId: user.id },
      select: { id: true, pinned: true },
    });
    if (!existing) {
      throw new AppActionError("Note not found.", "NOT_FOUND");
    }

    const updated = await prisma.forexNote.update({
      where: { id: existing.id },
      data: { pinned: !existing.pinned },
      select: { pinned: true },
    });

    revalidatePath("/forex/notebook");
    return ok(updated);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteForexNoteAction(
  noteId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();
    const existing = await prisma.forexNote.findFirst({
      where: { id: noteId, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppActionError("Note not found.", "NOT_FOUND");
    }

    await prisma.forexNote.delete({ where: { id: existing.id } });
    revalidatePath("/forex/notebook");
    return ok(undefined, "Note deleted.");
  } catch (error) {
    return handleActionError(error);
  }
}
