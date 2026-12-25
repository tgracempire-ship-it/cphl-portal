import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeCertificateStatus } from "@/lib/certificates";
import {
  canAccessTrainingStudio,
  isAuditor,
  isLeaderOrAdmin,
} from "@/lib/rbac";
import { redirect } from "./errors";

export async function load({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const initialTab =
    tab === "certificates" || tab === "compliance"
      ? "certificates"
      : tab === "programs"
        ? "programs"
        : tab === "attempts"
          ? "attempts"
          : "courses";
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const leaderView = isLeaderOrAdmin(user) || isAuditor(user);

  const [
    programs,
    progEnrollments,
    courses,
    enrollments,
    certificates,
    myAttempts,
  ] = await Promise.all([
    prisma.program.findMany({
      include: { requiredTrainings: { include: { course: true } } },
      orderBy: { code: "asc" },
    }),
    prisma.programEnrollment.findMany({ where: { userId: user.id } }),
    prisma.course.findMany({
      where:
        user.role === "GENERAL_USER" || user.role === "TIER2_MEMBER"
          ? { isPublished: true }
          : undefined,
      include: {
        _count: { select: { lessons: true, questions: true } },
        lessons: { select: { contentType: true } },
      },
      orderBy: { code: "asc" },
    }),
    prisma.enrollment.findMany({ where: { userId: user.id } }),
    prisma.certificate.findMany({
      where: leaderView ? undefined : { userId: user.id },
      include: {
        user: { select: { fullName: true, email: true, unit: true } },
        course: { select: { code: true, title: true, unit: true } },
      },
      orderBy: { issueDate: "desc" },
    }),
    prisma.quizAttempt.findMany({
      where: { userId: user.id },
      include: {
        course: { select: { code: true, title: true, unit: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  const myCerts = await prisma.certificate.findMany({
    where: { userId: user.id, status: { not: "RENEWED" } },
    orderBy: { issueDate: "desc" },
  });

  const progMap = new Map(
    progEnrollments.map((pe) => [pe.programId, pe.status]),
  );
  const enrollMap = new Map(enrollments.map((e) => [e.courseId, e]));
  const myCertMap = new Map<string, (typeof myCerts)[number]>();
  for (const c of myCerts) {
    if (!myCertMap.has(c.courseId)) myCertMap.set(c.courseId, c);
  }

  return {
    initialTab,
    programs: programs.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description,
      requiredCodes: p.requiredTrainings.map((rt) => rt.course.code),
      enrolledStatus: progMap.get(p.id) ?? null,
    })),
    courses: courses.map((c) => {
      const en = enrollMap.get(c.id);
      const cert = myCertMap.get(c.id);
      const computedStatus = cert
        ? computeCertificateStatus(cert.expiryDate, cert.status)
        : null;
      const videoCount = c.lessons.filter(
        (l) => l.contentType === "VIDEO",
      ).length;
      return {
        id: c.id,
        code: c.code,
        title: c.title,
        description: c.description,
        unit: c.unit,
        category: c.category,
        durationMinutes: c.durationMinutes,
        validityDays: c.validityDays,
        hasRefresherTrack: c.hasRefresherTrack,
        isStandalone: c.isStandalone,
        isPublished: c.isPublished,
        lessonCount: c._count.lessons,
        videoCount,
        questionCount: c._count.questions,
        enrollmentStatus: en?.status ?? null,
        isMandatory: en?.isMandatory ?? false,
        latestCertStatus: computedStatus,
        latestCertExpiry: cert ? cert.expiryDate.toISOString() : null,
      };
    }),
    certificates: certificates.map((c) => ({
      id: c.id,
      certificateCode: c.certificateCode,
      userName: c.user.fullName,
      userEmail: c.user.email,
      userUnit: c.user.unit,
      courseCode: c.course.code,
      courseTitle: c.course.title,
      courseUnit: c.course.unit,
      issueDate: c.issueDate.toISOString(),
      expiryDate: c.expiryDate.toISOString(),
      status: computeCertificateStatus(c.expiryDate, c.status),
      score: c.score,
      hasPrevious: Boolean(c.previousCertId),
    })),
    myAttempts: myAttempts.map((a) => ({
      id: a.id,
      courseId: a.courseId,
      courseCode: a.course.code,
      courseTitle: a.course.title,
      courseUnit: a.course.unit,
      score: a.score,
      passed: a.passed,
      isRefresher: a.isRefresher,
      createdAt: a.createdAt.toISOString(),
    })),
    isLeaderOrAdmin: leaderView,
    canManageStudio: canAccessTrainingStudio(user),
    canMutate: !isAuditor(user),
  };
}
