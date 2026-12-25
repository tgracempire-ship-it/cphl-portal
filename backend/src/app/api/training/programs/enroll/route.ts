import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { assertCanMutate, AuthorizationError } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";

const enrollSchema = z.object({
  programId: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const body = await req.json();
    const parsed = enrollSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid program selection." },
        { status: 400 },
      );
    }

    const program = await prisma.program.findUnique({
      where: { id: parsed.data.programId },
      include: { requiredTrainings: { include: { course: true } } },
    });
    if (!program) {
      return NextResponse.json(
        { error: "Program not found." },
        { status: 404 },
      );
    }

    const assignedCourses: string[] = [];

    await prisma.$transaction(async (tx) => {
      await tx.programEnrollment.upsert({
        where: { userId_programId: { userId: user.id, programId: program.id } },
        update: { status: "ACTIVE" },
        create: { userId: user.id, programId: program.id, status: "ACTIVE" },
      });

      for (const reqCourse of program.requiredTrainings) {
        if (!reqCourse.isCompulsory) continue;
        await tx.enrollment.upsert({
          where: {
            userId_courseId: { userId: user.id, courseId: reqCourse.courseId },
          },
          update: { isMandatory: true },
          create: {
            userId: user.id,
            courseId: reqCourse.courseId,
            status: "NOT_STARTED",
            progressPercent: 0,
            isMandatory: true,
          },
        });
        assignedCourses.push(reqCourse.course.code);
      }

      if (assignedCourses.length > 0) {
        await tx.notification.create({
          data: {
            userId: user.id,
            title: `Compulsory Trainings Assigned (${program.code})`,
            message: `Enrolling in ${program.name} assigned: ${assignedCourses.join(", ")}.`,
            priority: "HIGH",
            category: "CERTIFICATE",
            linkUrl: "/training",
          },
        });
      }
    });

    await writeAuditLog({
      actor: user,
      action: "PROGRAM_ENROLLED",
      entityType: "Program",
      entityId: program.id,
      newState: { programCode: program.code, assignedCourses },
    });

    return NextResponse.json({ ok: true, assignedCourses });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to enroll in program." },
      { status: 500 },
    );
  }
}
