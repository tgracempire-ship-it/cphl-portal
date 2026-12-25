import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canManageUnitTraining, isAuditor } from "@/lib/rbac";
import { readStoredFile, UploadValidationError } from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ storageKey: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { storageKey } = await params;
  const { searchParams } = new URL(req.url);
  const inline = searchParams.get("inline") === "1";

  const lesson = await prisma.courseLesson.findFirst({
    where: { storageKey },
    include: { course: true },
  });

  if (!lesson) {
    return NextResponse.json(
      { error: "Training media file not found." },
      { status: 404 },
    );
  }

  const canManage = canManageUnitTraining(user, lesson.course.unit);
  if (!lesson.course.isPublished && !canManage && !isAuditor(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (lesson.disableDownload && !inline && !canManage && !isAuditor(user)) {
    return NextResponse.json(
      { error: "Direct file download is disabled for this controlled lesson." },
      { status: 403 },
    );
  }

  try {
    const buffer = await readStoredFile(storageKey);
    const total = buffer.length;
    const mimeType = lesson.mimeType || "application/octet-stream";
    const fileName = (lesson.fileName || storageKey).replace(/"/g, "");
    const disposition = inline ? "inline" : "attachment";
    const rangeHeader = req.headers.get("range");

    // Log initial access (avoid flooding audit logs on every video byte-range chunk)
    if (!rangeHeader || rangeHeader.startsWith("bytes=0-")) {
      await writeAuditLog({
        actor: user,
        action: inline ? "TRAINING_MEDIA_STREAMED" : "TRAINING_MEDIA_DOWNLOADED",
        entityType: "CourseLesson",
        entityId: lesson.id,
        metadata: {
          courseCode: lesson.course.code,
          fileName,
          storageKey,
        },
      });
    }

    if (rangeHeader && rangeHeader.startsWith("bytes=")) {
      const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
      const start = Math.max(0, Number.parseInt(startStr || "0", 10) || 0);
      const requestedEnd = endStr
        ? Number.parseInt(endStr, 10)
        : total - 1;
      const end = Math.min(
        total - 1,
        Number.isNaN(requestedEnd) ? total - 1 : requestedEnd,
      );

      if (start >= total || start > end) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${total}` },
        });
      }

      const slice = buffer.subarray(start, end + 1);
      return new NextResponse(new Uint8Array(slice), {
        status: 206,
        headers: {
          "Content-Type": mimeType,
          "Content-Length": String(slice.length),
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Content-Disposition": `${disposition}; filename="${fileName}"`,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      });
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(total),
        "Accept-Ranges": "bytes",
        "Content-Disposition": `${disposition}; filename="${fileName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    if (err instanceof UploadValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Stored training media missing." },
      { status: 404 },
    );
  }
}
