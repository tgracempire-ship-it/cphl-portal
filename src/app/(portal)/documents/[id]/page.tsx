import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  canApproveUnitDocument,
  canEditUnitDocument,
  canViewUnitDocument,
} from "@/lib/rbac";
import { DocumentDetailClient } from "@/components/portal/document-detail-client";

export const dynamic = "force-dynamic";

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const doc = await prisma.document.findUnique({
    where: { id },
    include: {
      uploader: { select: { fullName: true } },
      versions: {
        orderBy: { versionNumber: "desc" },
        include: { uploadedBy: { select: { fullName: true } } },
      },
      comments: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { fullName: true, role: true } },
          attachments: true,
        },
      },
    },
  });

  if (!doc) notFound();
  if (!canViewUnitDocument(user, doc.unit)) redirect("/documents");

  const auditLogs = await prisma.auditLog.findMany({
    where: { entityType: "Document", entityId: doc.id },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return (
    <DocumentDetailClient
      key={doc.id}
      doc={{
        id: doc.id,
        docNumber: doc.docNumber,
        title: doc.title,
        description: doc.description,
        unit: doc.unit,
        category: doc.category,
        status: doc.status,
        uploaderName: doc.uploader.fullName,
        versions: doc.versions.map((v) => ({
          id: v.id,
          versionNumber: v.versionNumber,
          fileName: v.fileName,
          storageKey: v.storageKey,
          mimeType: v.mimeType,
          sizeBytes: v.sizeBytes,
          changeSummary: v.changeSummary,
          uploadedByName: v.uploadedBy.fullName,
          createdAt: v.createdAt.toISOString(),
        })),
        comments: doc.comments.map((c) => ({
          id: c.id,
          body: c.body,
          authorName: c.author.fullName,
          authorRole: c.author.role,
          createdAt: c.createdAt.toISOString(),
          attachments: c.attachments.map((a) => ({
            id: a.id,
            fileName: a.fileName,
            storageKey: a.storageKey,
            sizeBytes: a.sizeBytes,
          })),
        })),
      }}
      auditHistory={auditLogs.map((l) => ({
        id: l.id,
        action: l.action,
        actorEmail: l.actorEmail,
        createdAt: l.createdAt.toISOString(),
      }))}
      canEdit={canEditUnitDocument(user, doc.unit)}
      canApprove={canApproveUnitDocument(user, doc.unit)}
      viewerWatermark={`${user.email} · ${new Date().toISOString().slice(0, 10)}`}
    />
  );
}
