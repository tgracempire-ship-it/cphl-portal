import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeCertificateStatus } from "@/lib/certificates";
import { canViewGradebook } from "@/lib/rbac";
import { redirect } from "./errors";

export async function load() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const globalView = user.role === "SYSADMIN" || user.role === "AUDITOR";
  const unitView = canViewGradebook(user);

  const [
    courses,
    myEnrollments,
    myCerts,
    certs,
    recentAttempts,
    events,
    announcements,
    myNotifications,
    pendingRetrainingUsers,
  ] = await Promise.all([
    prisma.course.findMany({
      where:
        user.role === "GENERAL_USER" || user.role === "TIER2_MEMBER"
          ? { isPublished: true }
          : undefined,
      orderBy: { code: "asc" },
      include: {
        _count: { select: { lessons: true, questions: true } },
      },
    }),
    prisma.enrollment.findMany({ where: { userId: user.id } }),
    prisma.certificate.findMany({
      where: { userId: user.id, status: { not: "RENEWED" } },
      orderBy: { issueDate: "desc" },
    }),
    prisma.certificate.findMany({
      where: globalView
        ? { status: { not: "RENEWED" } }
        : unitView
          ? {
              status: { not: "RENEWED" },
              OR: [{ course: { unit: user.unit } }, { user: { unit: user.unit } }],
            }
          : { userId: user.id, status: { not: "RENEWED" } },
      include: {
        user: { select: { fullName: true, unit: true } },
        course: { select: { id: true, code: true, title: true } },
      },
      orderBy: { expiryDate: "asc" },
    }),
    prisma.quizAttempt.findMany({
      where: globalView
        ? undefined
        : unitView
          ? {
              OR: [{ course: { unit: user.unit } }, { user: { unit: user.unit } }],
            }
          : { userId: user.id },
      include: {
        user: { select: { fullName: true, unit: true } },
        course: { select: { code: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.calendarEvent.findMany({
      orderBy: { startsAt: "asc" },
      take: 4,
    }),
    prisma.announcement.findMany({
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
    prisma.notification.findMany({
      where: { userId: user.id, isRead: false },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.user.findMany({
      where: {
        clearanceStatus: "PENDING_RETRAINING",
        isActive: true,
        ...(globalView
          ? {}
          : unitView
            ? {}
            : { id: user.id }),
      },
      select: { id: true, fullName: true, unit: true, email: true },
    }),
  ]);

  const enrollMap = new Map(myEnrollments.map((e) => [e.courseId, e]));
  const myCertMap = new Map<string, (typeof myCerts)[number]>();
  for (const c of myCerts) {
    if (!myCertMap.has(c.courseId)) myCertMap.set(c.courseId, c);
  }

  const unitCounts = ["SAFETY", "QMS", "GENERAL"].map((u) => ({
    label: u === "GENERAL" ? "Core / Genomics" : u,
    count: courses.filter((c) => c.unit === u).length,
  }));

  return {
    user,
    coursesSummary: courses.map((c) => {
      const en = enrollMap.get(c.id);
      const myCert = myCertMap.get(c.id);
      const computedStatus = myCert
        ? computeCertificateStatus(myCert.expiryDate, myCert.status)
        : null;
      return {
        id: c.id,
        code: c.code,
        title: c.title,
        unit: c.unit,
        validityDays: c.validityDays,
        lessonCount: c._count.lessons,
        questionCount: c._count.questions,
        enrollmentStatus: en?.status ?? null,
        latestCertStatus: computedStatus,
        latestCertExpiry: myCert?.expiryDate ?? null,
      };
    }),
    certs: certs.map((c) => ({
      id: c.id,
      certificateCode: c.certificateCode,
      status: computeCertificateStatus(c.expiryDate, c.status),
      expiryDate: c.expiryDate,
      score: c.score,
      userName: c.user.fullName,
      userUnit: c.user.unit,
      courseId: c.course.id,
      courseCode: c.course.code,
      courseTitle: c.course.title,
    })),
    recentAttempts: recentAttempts.map((a) => ({
      id: a.id,
      userName: a.user.fullName,
      userUnit: a.user.unit,
      courseCode: a.course.code,
      courseTitle: a.course.title,
      score: a.score,
      passed: a.passed,
      createdAt: a.createdAt,
    })),
    unitCourseStats: unitCounts,
    events: events.map((e) => ({
      id: e.id,
      title: e.title,
      eventType: e.eventType,
      startsAt: e.startsAt,
    })),
    announcements: announcements.map((a) => ({
      id: a.id,
      title: a.title,
      summary: a.summary,
      publishedAt: a.publishedAt,
    })),
    myNotifications: myNotifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      priority: n.priority,
      category: n.category,
      linkUrl: n.linkUrl,
    })),
    pendingRetrainingUsers:
      user.role === "TIER2_LEADER" ||
      user.role === "SYSADMIN" ||
      user.role === "AUDITOR"
        ? pendingRetrainingUsers
        : [],
  };
}
