import {
  ForexCertificatesClient,
  SerializedCertificate,
} from "@/components/forex/ForexCertificatesClient";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ForexCertificatesPage() {
  const user = await requireUser();
  const rows = await prisma.forexCertificate.findMany({
    where: { userId: user.id },
    orderBy: [{ issuedAt: "desc" }, { createdAt: "desc" }],
  });

  const certificates: SerializedCertificate[] = rows.map((r) => ({
    id: r.id,
    certificateNo: r.certificateNo,
    certType: r.certType,
    issuedAt: r.issuedAt.toISOString(),
    issuedBy: r.issuedBy,
    title: r.title,
    imageData: r.imageData,
  }));

  return <ForexCertificatesClient certificates={certificates} />;
}
