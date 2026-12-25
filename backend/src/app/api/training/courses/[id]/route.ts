import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canManageUnitTraining,
} from "@/lib/rbac";
import { deleteStoredFile } from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";

const updateCourseSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  description: z.string().trim().min(5).max(1200).optional(),
  validityDays: z.number().int().min(7).max(1825).optional(),
  passingScore: z.number().int().min(50).max(100).optional(),
  maxRetakes: z.number().int().min(1).max(10).optional(),
  durationMinutes: z.number().int().min(5).max(600).optional(),
  hasRefresherTrack: z.boolean().optional(),
  refresherMinutes: z.number().int().min(5).max(240).nullable().optional(),
  isPublished: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id } = await params;
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    if (!canManageUnitTraining(user, course.unit)) {
      throw new AuthorizationError(
        `You can only modify training courses belonging to your unit (${user.unit}).`,
      );
    }

    const parsed = updateCourseSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid course update." },
        { status: 400 },
      );
    }

    const updated = await prisma.course.update({
      where: { id: course.id },
      data: parsed.data,
    });

    await writeAuditLog({
      actor: user,
      action: "COURSE_UPDATED",
      entityType: "Course",
      entityId: course.id,
      previousState: {
        title: course.title,
        validityDays: course.validityDays,
        passingScore: course.passingScore,
        isPublished: course.isPublished,
      },
      newState: {
        title: updated.title,
        validityDays: updated.validityDays,
        passingScore: updated.passingScore,
        isPublished: updated.isPublished,
      },
    });

    return NextResponse.json({ course: updated });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update course." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id } = await params;
    const course = await prisma.course.findUnique({
      where: { id },
      include: { lessons: { select: { storageKey: true } } },
    });
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    if (!canManageUnitTraining(user, course.unit)) {
      throw new AuthorizationError(
        `You can only delete training courses belonging to your unit (${user.unit}).`,
      );
    }

    await prisma.certificate.updateMany({
      where: { courseId: course.id },
      data: { previousCertId: null },
    });
    await prisma.course.delete({ where: { id: course.id } });

    for (const l of course.lessons) {
      if (l.storageKey && !l.storageKey.startsWith("seed-")) {
        await deleteStoredFile(l.storageKey);
      }
    }

    await writeAuditLog({
      actor: user,
      action: "COURSE_DELETED",
      entityType: "Course",
      entityId: course.id,
      previousState: { code: course.code, title: course.title, unit: course.unit },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to delete course." },
      { status: 500 },
    );
  }
}
