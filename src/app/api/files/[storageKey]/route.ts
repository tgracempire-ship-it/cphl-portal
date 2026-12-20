import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canViewUnitDocument } from "@/lib/rbac";
import { readStoredFile, UploadValidationError } from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ storageKey: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { storageKey } = await params;
  const { searchParams } = new URL(req.url);
  const inline = searchParams.get("inline") === "1";

  // Check ownership in DocumentVersion or CommentAttachment
  const version = await prisma.documentVersion.findFirst({
    where: { storageKey },
    include: { document: true },
  });

  let unit = "GENERAL";
  let fileName = storageKey;
  let mimeType = "application/octet-stream";
  let entityId = storageKey;

  if (version) {
    unit = version.document.unit;
    fileName = version.fileName;
    mimeType = version.mimeType;
    entityId = version.documentId;
  } else {
    const attachment = await prisma.commentAttachment.findFirst({
      where: { storageKey },
      include: { comment: { include: { document: true } } },
    });
    if (!attachment) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }
    unit = attachment.comment.document.unit;
    fileName = attachment.fileName;
    mimeType = attachment.mimeType;
    entityId = attachment.comment.documentId;
  }

  if (!canViewUnitDocument(user, unit)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const buffer = await readStoredFile(storageKey);

    await writeAuditLog({
      actor: user,
      action: inline ? "DOCUMENT_PREVIEWED" : "DOCUMENT_DOWNLOADED",
      entityType: "Document",
      entityId,
      metadata: { fileName, storageKey },
    });

    const disposition = inline ? "inline" : "attachment";
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `${disposition}; filename="${fileName.replace(/"/g, "")}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    if (err instanceof UploadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Stored file missing." }, { status: 404 });
  }
}
