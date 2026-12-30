import {
  CategoriesManagerClient,
  ManagedCategory,
} from "@/components/finance/CategoriesManagerClient";
import { requireUser } from "@/lib/auth";
import { seedDefaultCategoriesForUser } from "@/lib/default-categories";
import { prisma } from "@/lib/prisma";

export default async function CategoriesPage() {
  const user = await requireUser();
  await seedDefaultCategoriesForUser(user.id);

  const raw = await prisma.category.findMany({
    where: { userId: user.id },
    include: {
      _count: { select: { transactions: true } },
      subCategories: {
        orderBy: { name: "asc" },
        select: { id: true, name: true, isDefault: true },
      },
    },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });

  const categories: ManagedCategory[] = raw.map((c) => ({
    id: c.id,
    name: c.name,
    kind: c.kind,
    domain: c.domain,
    color: c.color,
    isDefault: c.isDefault,
    transactionCount: c._count.transactions,
    subCategories: c.subCategories,
  }));

  return <CategoriesManagerClient categories={categories} />;
}
