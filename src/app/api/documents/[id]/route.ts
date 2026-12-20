import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canViewUnitDocument } from "@/lib/rbac";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const doc = await prisma.document.findUnique({
    where: { id },
    include: {
      uploader: { select: { id: true, fullName: true, role: true, unit: true } },
      versions: {
        orderBy: { versionNumber: "desc" },
        include: { uploadedBy: { select: { fullName: true, role: true } } },
      },
      comments: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { id: true, fullName: true, role: true, unit: true } },
          attachments: true,
        },
      },
    },
  });

  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  if (!canViewUnitDocument(user, doc.unit)) {
    return NextResponse.json(
      { error: "Access denied: document belongs to a restricted unit." },
      { status: 403 }
    );
  }

  const auditHistory = await prisma.auditLog.findMany({
    where: { entityType: "Document", entityId: doc.id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ document: doc, auditHistory });
}
