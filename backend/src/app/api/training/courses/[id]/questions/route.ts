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

const singleQuestionSchema = z
  .object({
    prompt: z.string().trim().min(5).max(800),
    options: z.array(z.string().trim().min(1).max(300)).min(2).max(6),
    correctIndex: z.number().int().min(0),
    explanation: z.string().trim().max(600).optional().default(""),
    isRefresher: z.boolean().optional().default(false),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    message: "correctIndex must point to one of the provided options.",
  });

const batchOrSingleSchema = z.union([
  singleQuestionSchema,
  z.object({
    questions: z.array(singleQuestionSchema).min(1).max(100),
  }),
]);

export async function POST(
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
        `You do not have permission to manage exam questions for ${course.unit} courses.`,
      );
    }

    const parsed = batchOrSingleSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Invalid question format. Provide a prompt, 2–6 options, and a valid correctIndex.",
        },
        { status: 400 },
      );
    }

    const items =
      "questions" in parsed.data ? parsed.data.questions : [parsed.data];

    const created = await prisma.$transaction(
      items.map((item) =>
        prisma.quizQuestion.create({
          data: {
            courseId: course.id,
            prompt: item.prompt,
            optionsJson: JSON.stringify(item.options),
            correctIndex: item.correctIndex,
            explanation: item.explanation,
            isRefresher: item.isRefresher,
          },
        }),
      ),
    );

    await writeAuditLog({
      actor: user,
      action:
        created.length > 1 ? "QUIZ_QUESTIONS_IMPORTED" : "QUIZ_QUESTION_ADDED",
      entityType: "Course",
      entityId: course.id,
      newState: {
        courseCode: course.code,
        count: created.length,
      },
    });

    return NextResponse.json(
      {
        createdCount: created.length,
        questions: created.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          options: JSON.parse(q.optionsJson) as string[],
          correctIndex: q.correctIndex,
          explanation: q.explanation,
          isRefresher: q.isRefresher,
        })),
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[questions POST]", err);
    return NextResponse.json(
      { error: "Failed to save assessment question(s)." },
      { status: 500 },
    );
  }
}
