import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canEditUnitDocument,
  canViewUnitDocument,
} from "@/lib/rbac";
import { validateAndSaveUpload, UploadValidationError } from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const unitFilter = searchParams.get("unit");
  const statusFilter = searchParams.get("status");

  const docs = await prisma.document.findMany({
    where: {
      ...(unitFilter && unitFilter !== "ALL" ? { unit: unitFilter } : {}),
      ...(statusFilter && statusFilter !== "ALL" ? { status: statusFilter } : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: {
      uploader: { select: { fullName: true, role: true } },
      versions: {
        orderBy: { versionNumber: "desc" },
        take: 1,
      },
      _count: { select: { comments: true, versions: true } },
    },
  });

  const visible = docs.filter((d) => canViewUnitDocument(user, d.unit));
  return NextResponse.json({ documents: visible });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const formData = await req.formData();
    const title = String(formData.get("title") || "").trim();
    const description = String(formData.get("description") || "").trim();
    const unit = String(formData.get("unit") || user.unit || "QMS").toUpperCase();
    const category = String(formData.get("category") || "SOP").toUpperCase();
    const file = formData.get("file");

    if (!["QMS", "SAFETY", "GENERAL"].includes(unit)) {
      return NextResponse.json({ error: "Invalid unit specified." }, { status: 400 });
    }
    if (!canEditUnitDocument(user, unit)) {
      throw new AuthorizationError(
        `You do not have permission to upload documents to the ${unit} unit.`
      );
    }
    if (title.length < 3) {
      return NextResponse.json(
        { error: "Document title must be at least 3 characters." },
        { status: 400 }
      );
    }
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "A valid file upload is required." },
        { status: 400 }
      );
    }

    const saved = await validateAndSaveUpload(file);
    const count = await prisma.document.count();
    const docNumber = `CPHL-${unit}-${category}-${String(count + 1).padStart(3, "0")}-${Math.floor(10 + Math.random() * 89)}`;

    const doc = await prisma.$transaction(async (tx) => {
      const created = await tx.document.create({
        data: {
          docNumber,
          title,
          description,
          unit,
          category,
          status: "SUBMITTED",
          uploaderId: user.id,
        },
      });
      const v1 = await tx.documentVersion.create({
        data: {
          documentId: created.id,
          versionNumber: 1,
          fileName: saved.originalName,
          storageKey: saved.storageKey,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
          sha256: saved.sha256,
          changeSummary: "Initial submission",
          uploadedById: user.id,
        },
      });
      return tx.document.update({
        where: { id: created.id },
        data: { currentVersionId: v1.id },
        include: { versions: true },
      });
    });

    await writeAuditLog({
      actor: user,
      action: "DOCUMENT_UPLOADED",
      entityType: "Document",
      entityId: doc.id,
      newState: { docNumber: doc.docNumber, title: doc.title, unit, version: 1 },
    });

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError || err instanceof UploadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[documents POST]", err);
    return NextResponse.json({ error: "Failed to upload document." }, { status: 500 });
  }
}
