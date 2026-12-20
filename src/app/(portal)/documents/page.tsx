import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canEditUnitDocument, canViewUnitDocument } from "@/lib/rbac";
import { DocumentsClient } from "@/components/portal/documents-client";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const docs = await prisma.document.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      uploader: { select: { fullName: true } },
      _count: { select: { versions: true, comments: true } },
    },
  });

  const visible = docs
    .filter((d) => canViewUnitDocument(user, d.unit))
    .map((d) => ({
      id: d.id,
      docNumber: d.docNumber,
      title: d.title,
      unit: d.unit,
      category: d.category,
      status: d.status,
      updatedAt: d.updatedAt.toISOString(),
      uploaderName: d.uploader.fullName,
      versionCount: d._count.versions,
      commentCount: d._count.comments,
    }));

  const canUpload =
    canEditUnitDocument(user, "QMS") || canEditUnitDocument(user, "SAFETY");

  return (
    <DocumentsClient
      initialDocs={visible}
      canUpload={canUpload}
      defaultUnit={user.unit}
    />
  );
}
