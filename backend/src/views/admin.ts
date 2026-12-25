import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageAdmin } from "@/lib/rbac";
import { redirect } from "./errors";

export async function load() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canManageAdmin(user) && user.role !== "AUDITOR") {
    redirect("/dashboard");
  }

  const [users, courseCount, lessonCount, attemptCount, certCount, auditCount] =
    await Promise.all([
      prisma.user.findMany({
        orderBy: [{ role: "asc" }, { fullName: "asc" }],
        select: {
          id: true,
          email: true,
          fullName: true,
          title: true,
          role: true,
          unit: true,
          clearanceStatus: true,
          isActive: true,
        },
      }),
      prisma.course.count(),
      prisma.courseLesson.count(),
      prisma.quizAttempt.count(),
      prisma.certificate.count(),
      prisma.auditLog.count(),
    ]);

  return {
    users,
    canEdit: canManageAdmin(user),
    stats: {
      users: users.length,
      courses: courseCount,
      lessons: lessonCount,
      attempts: attemptCount,
      certificates: certCount,
      auditLogs: auditCount,
    },
  };
}
