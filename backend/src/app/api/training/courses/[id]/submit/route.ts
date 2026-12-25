import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canManageUnitTraining,
} from "@/lib/rbac";
import { generateCertificateCode } from "@/lib/certificates";
import { writeAuditLog } from "@/lib/audit";

const submitQuizSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0)),
  isRefresher: z.boolean().optional().default(false),
});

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
        questions: true,
        programLinks: { include: { program: true } },
      },
    });
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }
    if (!course.isPublished && !canManageUnitTraining(user, course.unit)) {
      throw new AuthorizationError("This course is not currently published.");
    }

    const body = await req.json();
    const parsed = submitQuizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid quiz submission." },
        { status: 400 },
      );
    }

    const useRefresher = parsed.data.isRefresher && course.hasRefresherTrack;
    const pool = useRefresher
      ? course.questions.filter((q) => q.isRefresher)
      : course.questions;
    const questions = pool.length > 0 ? pool : course.questions;

    if (questions.length === 0) {
      return NextResponse.json(
        { error: "No assessment questions configured." },
        { status: 400 },
      );
    }

    let correct = 0;
    for (const q of questions) {
      if (parsed.data.answers[q.id] === q.correctIndex) {
        correct += 1;
      }
    }
    const score = Math.round((correct / questions.length) * 100);
    const passed = score >= course.passingScore;

    const result = await prisma.$transaction(
      async (tx) => {
        const attempt = await tx.quizAttempt.create({
          data: {
            userId: user.id,
            courseId: course.id,
            score,
            passed,
            answersJson: JSON.stringify(parsed.data.answers),
            isRefresher: useRefresher,
          },
        });

        let newCertificate = null;

        if (passed) {
          const latestCert = await tx.certificate.findFirst({
            where: {
              userId: user.id,
              courseId: course.id,
              status: { not: "RENEWED" },
            },
            orderBy: { issueDate: "desc" },
          });

          if (latestCert) {
            await tx.certificate.update({
              where: { id: latestCert.id },
              data: { status: "RENEWED" },
            });
          }

          const issueDate = new Date();
          const expiryDate = new Date(
            issueDate.getTime() + course.validityDays * 24 * 60 * 60 * 1000,
          );

          const [createdCert] = await Promise.all([
            tx.certificate.create({
              data: {
                certificateCode: generateCertificateCode(course.code),
                userId: user.id,
                courseId: course.id,
                issueDate,
                validityDays: course.validityDays,
                expiryDate,
                status: "VALID",
                score,
                previousCertId: latestCert?.id ?? null,
              },
            }),
            tx.enrollment.upsert({
              where: {
                userId_courseId: { userId: user.id, courseId: course.id },
              },
              update: {
                status: "COMPLETED",
                progressPercent: 100,
                completedAt: issueDate,
              },
              create: {
                userId: user.id,
                courseId: course.id,
                status: "COMPLETED",
                progressPercent: 100,
                completedAt: issueDate,
              },
            }),
          ]);
          newCertificate = createdCert;

          const remainingExpired = await tx.certificate.count({
            where: {
              userId: user.id,
              status: "EXPIRED",
              course: {
                programLinks: {
                  some: { isCompulsory: true },
                },
              },
            },
          });
          if (remainingExpired === 0) {
            await Promise.all([
              tx.user.update({
                where: { id: user.id },
                data: { clearanceStatus: "CLEARED" },
              }),
              tx.programEnrollment.updateMany({
                where: { userId: user.id, status: "PENDING_RETRAINING" },
                data: { status: "CLEARED" },
              }),
            ]);
          }

          await tx.notification.create({
            data: {
              userId: user.id,
              title: `E-Certificate Issued: ${course.code}`,
              message: `Congratulations! You passed "${course.title}" with ${score}%. Certificate ${newCertificate.certificateCode} is valid until ${expiryDate.toLocaleDateString("en-GB")}.`,
              priority: "NORMAL",
              category: "CERTIFICATE",
              linkUrl: `/training?tab=certificates`,
            },
          });
        }

        return { attempt, newCertificate };
      },
      { maxWait: 15_000, timeout: 30_000 },
    );

    await writeAuditLog({
      actor: user,
      action: passed ? "CERTIFICATE_ISSUED" : "QUIZ_ATTEMPT_FAILED",
      entityType: "Course",
      entityId: course.id,
      newState: {
        score,
        passed,
        certificateCode: result.newCertificate?.certificateCode ?? null,
        isRefresher: useRefresher,
      },
    });

    return NextResponse.json({
      score,
      passed,
      passingScore: course.passingScore,
      correct,
      total: questions.length,
      certificate: result.newCertificate,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[quiz submit]", err);
    return NextResponse.json(
      { error: "Failed to submit assessment." },
      { status: 500 },
    );
  }
}
