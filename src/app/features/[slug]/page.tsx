import { notFound } from "next/navigation";
import { FeatureDetailClient } from "@/components/landing/FeatureDetailClient";
import { getSession } from "@/lib/auth";
import { FEATURES_CATALOG } from "@/lib/features-catalog";

export default async function FeatureDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const feature = FEATURES_CATALOG[slug];
  if (!feature) {
    notFound();
  }

  const session = await getSession();

  return (
    <FeatureDetailClient
      feature={feature}
      isAuthenticated={Boolean(session)}
    />
  );
}
