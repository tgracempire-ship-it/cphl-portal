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
    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }
    if (!canEditUnitDocument(user, doc.unit)) {
      throw new AuthorizationError(
        `Only ${doc.unit} unit members (or SysAdmin) can comment on this document.`
      );
    }

    const formData = await req.formData();
    const body = String(formData.get("body") || "").trim();
    const parentIdRaw = String(formData.get("parentId") || "").trim();
    const parentId = parentIdRaw || null;
    const attachment = formData.get("attachment");

    if (body.length < 2) {
      return NextResponse.json(
        { error: "Comment text cannot be empty." },
        { status: 400 }
      );
    }

    let savedAttachment = null;
    if (attachment instanceof File && attachment.size > 0) {
      savedAttachment = await validateAndSaveUpload(attachment);
    }

    const comment = await prisma.documentComment.create({
      data: {
        documentId: doc.id,
        authorId: user.id,
        parentId,
        body,
        ...(savedAttachment
          ? {
              attachments: {
                create: {
                  fileName: savedAttachment.originalName,
                  storageKey: savedAttachment.storageKey,
                  mimeType: savedAttachment.mimeType,
                  sizeBytes: savedAttachment.sizeBytes,
                  sha256: savedAttachment.sha256,
                },
              },
            }
          : {}),
      },
      include: {
        author: { select: { id: true, fullName: true, role: true, unit: true } },
        attachments: true,
      },
    });

    await writeAuditLog({
      actor: user,
      action: "DOCUMENT_COMMENT_ADDED",
      entityType: "Document",
      entityId: doc.id,
      newState: {
        commentId: comment.id,
        hasAttachment: Boolean(savedAttachment),
      },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError || err instanceof UploadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to add comment." }, { status: 500 });
  }
}
