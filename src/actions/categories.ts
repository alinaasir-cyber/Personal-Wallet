"use server";

import { revalidatePath } from "next/cache";
import { ActionResult, AppActionError, handleActionError, ok } from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { slugify } from "@/lib/default-categories";
import { prisma } from "@/lib/prisma";
import { createCategorySchema, createSubCategorySchema } from "@/lib/validations";

function revalidateAllViews() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/income");
  revalidatePath("/categories");
  revalidatePath("/gym");
  revalidatePath("/vacation");
  revalidatePath("/health");
  revalidatePath("/date");
  revalidatePath("/investments");
}

export async function createCategoryAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = createCategorySchema.parse(input);
    const baseSlug = slugify(parsed.name);

    if (!baseSlug) {
      throw new AppActionError("Category name must include letters or numbers.", "VALIDATION");
    }

    const existing = await prisma.category.findFirst({
      where: { userId: user.id, slug: baseSlug },
      select: { id: true },
    });

    if (existing) {
      throw new AppActionError("A category with this name already exists.", "CONFLICT");
    }

    const category = await prisma.category.create({
      data: {
        userId: user.id,
        name: parsed.name,
        slug: baseSlug,
        kind: parsed.kind,
        domain: "CUSTOM",
        icon: parsed.kind === "INCOME" ? "trending-up" : parsed.kind === "INVESTMENT" ? "coins" : "wallet",
        color: parsed.color,
        isDefault: false,
      },
      select: { id: true },
    });

    revalidateAllViews();
    return ok({ id: category.id }, `Category "${parsed.name}" added.`);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function createSubCategoryAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUserAction();
    const parsed = createSubCategorySchema.parse(input);

    const parent = await prisma.category.findFirst({
      where: { id: parsed.categoryId, userId: user.id },
      select: { id: true },
    });

    if (!parent) {
      throw new AppActionError("Selected category was not found.", "NOT_FOUND");
    }

    const slug = slugify(parsed.name);
    if (!slug) {
      throw new AppActionError("Sub-category name must include letters or numbers.", "VALIDATION");
    }

    const duplicate = await prisma.subCategory.findFirst({
      where: { categoryId: parent.id, slug },
      select: { id: true },
    });

    if (duplicate) {
      throw new AppActionError(
        "This sub-category already exists under the selected category.",
        "CONFLICT"
      );
    }

    const sub = await prisma.subCategory.create({
      data: {
        userId: user.id,
        categoryId: parent.id,
        name: parsed.name,
        slug,
        isDefault: false,
      },
      select: { id: true },
    });

    revalidateAllViews();
    return ok({ id: sub.id }, `Sub-category "${parsed.name}" added.`);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteCategoryAction(
  categoryId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();

    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId: user.id },
      include: { _count: { select: { transactions: true } } },
    });

    if (!category) {
      throw new AppActionError("Category not found.", "NOT_FOUND");
    }

    if (category.isDefault) {
      throw new AppActionError("Core categories cannot be deleted.", "VALIDATION");
    }

    if (category._count.transactions > 0) {
      throw new AppActionError(
        "Move or delete transactions in this category before removing it.",
        "CONFLICT"
      );
    }

    await prisma.category.delete({ where: { id: category.id } });
    revalidateAllViews();
    return ok(undefined, `Category "${category.name}" deleted.`);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteSubCategoryAction(
  subCategoryId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireUserAction();

    const sub = await prisma.subCategory.findFirst({
      where: { id: subCategoryId, userId: user.id },
      select: { id: true, name: true, isDefault: true },
    });

    if (!sub) {
      throw new AppActionError("Sub-category not found.", "NOT_FOUND");
    }

    if (sub.isDefault) {
      throw new AppActionError("Core sub-categories cannot be deleted.", "VALIDATION");
    }

    await prisma.subCategory.delete({ where: { id: sub.id } });
    revalidateAllViews();
    return ok(undefined, `Sub-category "${sub.name}" deleted.`);
  } catch (error) {
    return handleActionError(error);
  }
}
