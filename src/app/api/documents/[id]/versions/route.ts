import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canEditUnitDocument,
} from "@/lib/rbac";
import { UploadValidationError, validateAndSaveUpload } from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id } = await params;
    const doc = await prisma.document.findUnique({
      where: { id },
      include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
    });

    if (!doc) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }
    if (!canEditUnitDocument(user, doc.unit)) {
      throw new AuthorizationError("You do not have permission to upload a new version to this unit.");
    }

    const formData = await req.formData();
    const changeSummary = String(formData.get("changeSummary") || "").trim() || "Updated revision";
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "A valid file is required." }, { status: 400 });
    }

    const saved = await validateAndSaveUpload(file);
    const nextVersion = (doc.versions[0]?.versionNumber ?? 0) + 1;

    const version = await prisma.$transaction(async (tx) => {
      const v = await tx.documentVersion.create({
        data: {
          documentId: doc.id,
          versionNumber: nextVersion,
          fileName: saved.originalName,
          storageKey: saved.storageKey,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
          sha256: saved.sha256,
          changeSummary,
          uploadedById: user.id,
        },
      });
      await tx.document.update({
        where: { id: doc.id },
        data: {
          currentVersionId: v.id,
          status: doc.status === "REVISIONS_REQUESTED" ? "UNDER_REVIEW" : doc.status,
        },
      });
      return v;
    });

    await writeAuditLog({
      actor: user,
      action: "DOCUMENT_VERSION_UPLOADED",
      entityType: "Document",
      entityId: doc.id,
      previousState: { version: nextVersion - 1, status: doc.status },
      newState: { version: nextVersion, fileName: saved.originalName, changeSummary },
    });

    return NextResponse.json({ version }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError || err instanceof UploadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to upload version." }, { status: 500 });
  }
}
