import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeCertificateStatus } from "@/lib/certificates";
import { canViewGradebook, isAuditor } from "@/lib/rbac";
import { redirect } from "./errors";

export async function load() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canViewGradebook(user)) {
    redirect("/dashboard");
  }

  const globalView = user.role === "SYSADMIN" || user.role === "AUDITOR";
  const scopeLabel = globalView
    ? "All Units (QMS, Safety & Core)"
    : `${user.unit} Unit Scope`;

  const [attempts, certificates] = await Promise.all([
    prisma.quizAttempt.findMany({
      where: globalView
        ? undefined
        : {
            OR: [{ course: { unit: user.unit } }, { user: { unit: user.unit } }],
          },
      include: {
        user: { select: { id: true, fullName: true, email: true, unit: true } },
        course: { select: { id: true, code: true, title: true, unit: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 250,
    }),
    prisma.certificate.findMany({
      where: globalView
        ? undefined
        : {
            OR: [{ course: { unit: user.unit } }, { user: { unit: user.unit } }],
          },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            unit: true,
            clearanceStatus: true,
          },
        },
        course: { select: { id: true, code: true, title: true, unit: true } },
      },
      orderBy: { expiryDate: "asc" },
    }),
  ]);

  return {
    user,
    scopeLabel,
    canRemind:
      !isAuditor(user) &&
      (user.role === "SYSADMIN" || user.role === "TIER2_LEADER"),
    attempts: attempts.map((a) => ({
      id: a.id,
      userId: a.user.id,
      userName: a.user.fullName,
      userEmail: a.user.email,
      userUnit: a.user.unit,
      courseId: a.course.id,
      courseCode: a.course.code,
      courseTitle: a.course.title,
      courseUnit: a.course.unit,
      score: a.score,
      passed: a.passed,
      isRefresher: a.isRefresher,
      createdAt: a.createdAt,
    })),
    certificates: certificates.map((c) => ({
      id: c.id,
      certificateCode: c.certificateCode,
      userId: c.user.id,
      userName: c.user.fullName,
      userEmail: c.user.email,
      userUnit: c.user.unit,
      clearanceStatus: c.user.clearanceStatus,
      courseId: c.course.id,
      courseCode: c.course.code,
      courseTitle: c.course.title,
      courseUnit: c.course.unit,
      issueDate: c.issueDate,
      expiryDate: c.expiryDate,
      validityDays: c.validityDays,
      status: computeCertificateStatus(c.expiryDate, c.status),
      score: c.score,
      hasPrevious: Boolean(c.previousCertId),
    })),
  };
}
