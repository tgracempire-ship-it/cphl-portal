import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canManageUnitTraining,
} from "@/lib/rbac";
import { deleteStoredFile } from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; lessonId: string }> },
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id, lessonId } = await params;
    const lesson = await prisma.courseLesson.findUnique({
      where: { id: lessonId },
      include: { course: true },
    });

    if (!lesson || lesson.courseId !== id) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    if (!canManageUnitTraining(user, lesson.course.unit)) {
      throw new AuthorizationError(
        `You do not have permission to delete lessons from ${lesson.course.unit} courses.`,
      );
    }

    await prisma.courseLesson.delete({ where: { id: lesson.id } });
    if (lesson.storageKey && !lesson.storageKey.startsWith("seed-")) {
      await deleteStoredFile(lesson.storageKey);
    }

    await writeAuditLog({
      actor: user,
      action: "COURSE_LESSON_REMOVED",
      entityType: "Course",
      entityId: id,
      previousState: {
        lessonId: lesson.id,
        title: lesson.title,
        contentType: lesson.contentType,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to remove lesson." },
      { status: 500 },
    );
  }
}
