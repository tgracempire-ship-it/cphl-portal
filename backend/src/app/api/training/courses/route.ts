import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canManageUnitTraining,
} from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";

const createCourseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/, "Course code may only contain letters, digits, hyphens, and underscores."),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(1200),
  unit: z.enum(["QMS", "SAFETY", "GENERAL"]),
  category: z
    .enum(["BSL3", "GENOMICS", "QMS", "SAFETY", "GENERAL"])
    .optional()
    .default("GENERAL"),
  validityDays: z.number().int().min(7).max(1825).default(42),
  passingScore: z.number().int().min(50).max(100).default(80),
  maxRetakes: z.number().int().min(1).max(10).default(3),
  durationMinutes: z.number().int().min(5).max(600).default(30),
  hasRefresherTrack: z.boolean().optional().default(false),
  refresherMinutes: z.number().int().min(5).max(240).nullable().optional(),
  isPublished: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const parsed = createCourseSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid course details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const normalizedCode = data.code.toUpperCase();

    if (!canManageUnitTraining(user, data.unit)) {
      throw new AuthorizationError(
        `You do not have permission to create training courses for the ${data.unit} unit.`,
      );
    }

    const existing = await prisma.course.findUnique({
      where: { code: normalizedCode },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: `A course with code ${normalizedCode} already exists.` },
        { status: 409 },
      );
    }

    const course = await prisma.course.create({
      data: {
        code: normalizedCode,
        title: data.title,
        description: data.description,
        unit: data.unit,
        category: data.category,
        validityDays: data.validityDays,
        passingScore: data.passingScore,
        maxRetakes: data.maxRetakes,
        durationMinutes: data.durationMinutes,
        hasRefresherTrack: data.hasRefresherTrack,
        refresherMinutes: data.hasRefresherTrack
          ? (data.refresherMinutes ?? 15)
          : null,
        isPublished: data.isPublished,
      },
    });

    await writeAuditLog({
      actor: user,
      action: "COURSE_CREATED",
      entityType: "Course",
      entityId: course.id,
      newState: {
        code: course.code,
        title: course.title,
        unit: course.unit,
        validityDays: course.validityDays,
      },
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[training/courses POST]", err);
    return NextResponse.json(
      { error: "Failed to create course." },
      { status: 500 },
    );
  }
}
