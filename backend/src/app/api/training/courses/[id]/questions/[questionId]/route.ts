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

const updateQuestionSchema = z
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

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> },
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id, questionId } = await params;
    const question = await prisma.quizQuestion.findUnique({
      where: { id: questionId },
      include: { course: true },
    });
    if (!question || question.courseId !== id) {
      return NextResponse.json(
        { error: "Assessment question not found." },
        { status: 404 },
      );
    }

    if (!canManageUnitTraining(user, question.course.unit)) {
      throw new AuthorizationError(
        `You do not have permission to edit exam questions for ${question.course.unit} courses.`,
      );
    }

    const parsed = updateQuestionSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid question parameters.",
        },
        { status: 400 },
      );
    }

    const updated = await prisma.quizQuestion.update({
      where: { id: question.id },
      data: {
        prompt: parsed.data.prompt,
        optionsJson: JSON.stringify(parsed.data.options),
        correctIndex: parsed.data.correctIndex,
        explanation: parsed.data.explanation,
        isRefresher: parsed.data.isRefresher,
      },
    });

    await writeAuditLog({
      actor: user,
      action: "QUIZ_QUESTION_UPDATED",
      entityType: "Course",
      entityId: id,
      previousState: { questionId: question.id, prompt: question.prompt },
      newState: { questionId: updated.id, prompt: updated.prompt },
    });

    return NextResponse.json({
      question: {
        id: updated.id,
        prompt: updated.prompt,
        options: JSON.parse(updated.optionsJson) as string[],
        correctIndex: updated.correctIndex,
        explanation: updated.explanation,
        isRefresher: updated.isRefresher,
      },
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update question." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> },
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id, questionId } = await params;
    const question = await prisma.quizQuestion.findUnique({
      where: { id: questionId },
      include: { course: true },
    });
    if (!question || question.courseId !== id) {
      return NextResponse.json(
        { error: "Assessment question not found." },
        { status: 404 },
      );
    }

    if (!canManageUnitTraining(user, question.course.unit)) {
      throw new AuthorizationError(
        `You do not have permission to delete exam questions from ${question.course.unit} courses.`,
      );
    }

    await prisma.quizQuestion.delete({ where: { id: question.id } });

    await writeAuditLog({
      actor: user,
      action: "QUIZ_QUESTION_DELETED",
      entityType: "Course",
      entityId: id,
      previousState: { questionId: question.id, prompt: question.prompt },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to delete question." },
      { status: 500 },
    );
  }
}
