import { CategoryDomain, CategoryKind, Prisma } from "@prisma/client";
import { CategoryOption } from "@/components/finance/TransactionModal";
import { TransactionRow } from "@/components/finance/TransactionTable";
import { ResolvedDateFilter } from "@/lib/date-range";
import { seedDefaultCategoriesForUser } from "@/lib/default-categories";
import { prisma } from "@/lib/prisma";

export async function getUserCategoriesAndMeta(userId: string): Promise<{
  categories: CategoryOption[];
  availableYears: number[];
  knownGyms: string[];
}> {
  const [initialCategories, yearRows, gymRows] = await Promise.all([
    prisma.category.findMany({
      where: { userId },
      include: {
        subCategories: {
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true },
        },
      },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    }),
    prisma.$queryRaw<{ year: number }[]>`
      SELECT DISTINCT EXTRACT(YEAR FROM "occurredAt")::int AS year
      FROM "Transaction"
      WHERE "userId" = ${userId}
    `,
    prisma.transaction.findMany({
      where: { userId, gymName: { not: null } },
      distinct: ["gymName"],
      select: { gymName: true },
    }),
  ]);

  let rawCategories = initialCategories;
  if (rawCategories.length === 0) {
    await seedDefaultCategoriesForUser(userId);
    rawCategories = await prisma.category.findMany({
      where: { userId },
      include: {
        subCategories: {
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true },
        },
      },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    });
  }

  const currentYear = new Date().getFullYear();
  const yearSet = new Set<number>([currentYear, currentYear + 1]);
  for (const row of yearRows) {
    yearSet.add(row.year);
  }

  const availableYears = Array.from(yearSet).sort((a, b) => b - a);
  const knownGyms = gymRows
    .map((r) => r.gymName)
    .filter((v): v is string => Boolean(v));

  const categories: CategoryOption[] = rawCategories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    kind: c.kind,
    domain: c.domain,
    color: c.color,
    subCategories: c.subCategories,
  }));

  return { categories, availableYears, knownGyms };
}

export async function getFilteredTransactions(
  userId: string,
  filter: ResolvedDateFilter,
  options?: {
    domain?: CategoryDomain;
    kind?: CategoryKind;
    categoryId?: string;
    query?: string;
  }
): Promise<TransactionRow[]> {
  const where: Prisma.TransactionWhereInput = { userId };

  if (filter.startDate || filter.endDate) {
    where.occurredAt = {
      ...(filter.startDate ? { gte: filter.startDate } : {}),
      ...(filter.endDate ? { lte: filter.endDate } : {}),
    };
  }

  if (options?.domain) {
    where.category = { domain: options.domain };
  }

  if (options?.kind) {
    where.kind = options.kind;
  }

  if (options?.categoryId) {
    where.categoryId = options.categoryId;
  }

  if (options?.query?.trim()) {
    const q = options.query.trim();
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { notes: { contains: q, mode: "insensitive" } },
      { gymName: { contains: q, mode: "insensitive" } },
      { itemName: { contains: q, mode: "insensitive" } },
      { tripName: { contains: q, mode: "insensitive" } },
      { venueName: { contains: q, mode: "insensitive" } },
      { personName: { contains: q, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.transaction.findMany({
    where,
    select: {
      id: true,
      categoryId: true,
      subCategoryId: true,
      kind: true,
      title: true,
      amountUsd: true,
      occurredAt: true,
      notes: true,
      paymentMethod: true,
      vacationTripId: true,
      gymName: true,
      gymSubType: true,
      itemName: true,
      tripName: true,
      venueName: true,
      travelParty: true,
      healthFor: true,
      personName: true,
      facilityType: true,
      medicalReceiptName: true,
      datePhotoName: true,
      category: {
        select: { name: true, domain: true, color: true },
      },
      subCategory: {
        select: { name: true },
      },
    },
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
  });

  return rows.map((r) => ({
    id: r.id,
    categoryId: r.categoryId,
    subCategoryId: r.subCategoryId,
    categoryName: r.category.name,
    categoryDomain: r.category.domain,
    categoryColor: r.category.color,
    kind: r.kind,
    subCategoryName: r.subCategory?.name ?? null,
    title: r.title,
    amountUsd: Number(r.amountUsd),
    occurredAt: r.occurredAt.toISOString(),
    notes: r.notes,
    paymentMethod: r.paymentMethod,
    vacationTripId: r.vacationTripId,
    gymName: r.gymName,
    gymSubType: r.gymSubType,
    itemName: r.itemName,
    tripName: r.tripName,
    venueName: r.venueName,
    travelParty: r.travelParty,
    healthFor: r.healthFor,
    personName: r.personName,
    facilityType: r.facilityType,
    medicalReceiptName: r.medicalReceiptName,
    datePhotoName: r.datePhotoName,
  }));
}
