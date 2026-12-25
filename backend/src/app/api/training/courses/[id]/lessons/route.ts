import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canManageUnitTraining,
} from "@/lib/rbac";
import {
  deleteStoredFile,
  finalizeDirectUpload,
  UploadValidationError,
  validateAndSaveUpload,
  type ValidatedUpload,
} from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id } = await params;
    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        lessons: { orderBy: { orderIndex: "desc" }, take: 1 },
      },
    });
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }
    if (!canManageUnitTraining(user, course.unit)) {
      throw new AuthorizationError(
        `You do not have permission to upload lessons or videos to ${course.unit} courses.`,
      );
    }

    const contentTypeHeader = req.headers.get("content-type") || "";
    let title = "";
    let contentType = "VIDEO";
    let contentBody = "";
    let mediaUrl: string | null = null;
    let durationMinutes = 10;
    let disableDownload = true;
    let uploadTicket = "";
    let file: File | null = null;

    if (contentTypeHeader.includes("application/json")) {
      const body = (await req.json()) as {
        title?: string;
        contentType?: string;
        contentBody?: string;
        mediaUrl?: string;
        durationMinutes?: number;
        disableDownload?: boolean;
        uploadTicket?: string;
      };
      title = String(body.title || "").trim();
      contentType = String(body.contentType || "VIDEO").toUpperCase();
      contentBody = String(body.contentBody || "").trim();
      mediaUrl = body.mediaUrl ? String(body.mediaUrl).trim() : null;
      durationMinutes = Math.max(1, Math.min(240, Number(body.durationMinutes) || 10));
      disableDownload = Boolean(body.disableDownload ?? true);
      uploadTicket = String(body.uploadTicket || "").trim();
    } else {
      const fd = await req.formData();
      title = String(fd.get("title") || "").trim();
      contentType = String(fd.get("contentType") || "VIDEO").toUpperCase();
      contentBody = String(fd.get("contentBody") || "").trim();
      const rawUrl = String(fd.get("mediaUrl") || "").trim();
      mediaUrl = rawUrl || null;
      durationMinutes = Math.max(
        1,
        Math.min(240, Number(fd.get("durationMinutes")) || 10),
      );
      disableDownload = fd.get("disableDownload") !== "false";
      uploadTicket = String(fd.get("uploadTicket") || "").trim();
      const rawFile = fd.get("file");
      if (rawFile instanceof File && rawFile.size > 0) file = rawFile;
    }

    if (title.length < 3) {
      return NextResponse.json(
        { error: "Lesson title must be at least 3 characters." },
        { status: 400 },
      );
    }
    if (!["VIDEO", "DOCUMENT", "ARTICLE"].includes(contentType)) {
      return NextResponse.json(
        { error: "Lesson contentType must be VIDEO, DOCUMENT, or ARTICLE." },
        { status: 400 },
      );
    }
    if (mediaUrl) {
      try {
        const parsedUrl = new URL(mediaUrl);
        if (parsedUrl.protocol !== "https:") {
          return NextResponse.json(
            { error: "External media URL must use HTTPS." },
            { status: 400 },
          );
        }
      } catch {
        return NextResponse.json(
          { error: "Invalid external media URL." },
          { status: 400 },
        );
      }
    }

    let savedMedia: ValidatedUpload | null = null;
    if (uploadTicket) {
      savedMedia = await finalizeDirectUpload(uploadTicket, user.id);
      const alreadyUsed = await prisma.courseLesson.findFirst({
        where: { storageKey: savedMedia.storageKey },
        select: { id: true },
      });
      if (alreadyUsed) {
        throw new UploadValidationError(
          "This uploaded training file has already been attached to a lesson.",
        );
      }
    } else if (file) {
      savedMedia = await validateAndSaveUpload(file);
    }

    if (contentType === "VIDEO" && !savedMedia && !mediaUrl) {
      return NextResponse.json(
        {
          error:
            "Video lessons require an uploaded video file (MP4/WEBM/MOV) or an HTTPS video URL.",
        },
        { status: 400 },
      );
    }
    if (contentType === "ARTICLE" && contentBody.length < 5) {
      return NextResponse.json(
        { error: "Article lessons require lesson text." },
        { status: 400 },
      );
    }

    const nextOrder = (course.lessons[0]?.orderIndex ?? 0) + 1;

    let lesson;
    try {
      lesson = await prisma.courseLesson.create({
        data: {
          courseId: course.id,
          orderIndex: nextOrder,
          title,
          contentType,
          contentBody,
          mediaUrl,
          storageKey: savedMedia?.storageKey ?? null,
          fileName: savedMedia?.originalName ?? null,
          mimeType: savedMedia?.mimeType ?? null,
          sizeBytes: savedMedia?.sizeBytes ?? null,
          sha256: savedMedia?.sha256 ?? null,
          disableDownload,
          durationMinutes,
        },
      });
    } catch (dbErr) {
      if (savedMedia) {
        await deleteStoredFile(savedMedia.storageKey);
      }
      throw dbErr;
    }

    await writeAuditLog({
      actor: user,
      action: "COURSE_LESSON_ADDED",
      entityType: "Course",
      entityId: course.id,
      newState: {
        lessonId: lesson.id,
        title: lesson.title,
        contentType: lesson.contentType,
        fileName: lesson.fileName,
      },
    });

    return NextResponse.json({ lesson }, { status: 201 });
  } catch (err) {
    if (
      err instanceof AuthorizationError ||
      err instanceof UploadValidationError
    ) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[lessons POST]", err);
    return NextResponse.json(
      { error: "Failed to add course lesson." },
      { status: 500 },
    );
  }
}
