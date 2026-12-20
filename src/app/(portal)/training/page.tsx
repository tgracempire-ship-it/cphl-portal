import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAuditor, isLeaderOrAdmin } from "@/lib/rbac";
import { TrainingClient } from "@/components/portal/training-client";

export const dynamic = "force-dynamic";

export default async function TrainingPage({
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
        : "courses";
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const leaderView = isLeaderOrAdmin(user) || isAuditor(user);

  const [programs, progEnrollments, courses, enrollments, certificates] =
    await Promise.all([
      prisma.program.findMany({
        include: { requiredTrainings: { include: { course: true } } },
        orderBy: { code: "asc" },
      }),
      prisma.programEnrollment.findMany({ where: { userId: user.id } }),
      prisma.course.findMany({ orderBy: { code: "asc" } }),
      prisma.enrollment.findMany({ where: { userId: user.id } }),
      prisma.certificate.findMany({
        where: leaderView ? undefined : { userId: user.id },
        include: {
          user: { select: { fullName: true, email: true, unit: true } },
          course: { select: { code: true, title: true } },
        },
        orderBy: { issueDate: "desc" },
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

  return (
    <TrainingClient
      key={initialTab}
      initialTab={initialTab}
      programs={programs.map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        description: p.description,
        requiredCodes: p.requiredTrainings.map((rt) => rt.course.code),
        enrolledStatus: progMap.get(p.id) ?? null,
      }))}
      courses={courses.map((c) => {
        const en = enrollMap.get(c.id);
        const cert = myCertMap.get(c.id);
        return {
          id: c.id,
          code: c.code,
          title: c.title,
          description: c.description,
          category: c.category,
          durationMinutes: c.durationMinutes,
          validityDays: c.validityDays,
          hasRefresherTrack: c.hasRefresherTrack,
          isStandalone: c.isStandalone,
          enrollmentStatus: en?.status ?? null,
          isMandatory: en?.isMandatory ?? false,
          latestCertStatus: cert?.status ?? null,
          latestCertExpiry: cert ? cert.expiryDate.toISOString() : null,
        };
      })}
      certificates={certificates.map((c) => ({
        id: c.id,
        certificateCode: c.certificateCode,
        userName: c.user.fullName,
        userEmail: c.user.email,
        userUnit: c.user.unit,
        courseCode: c.course.code,
        courseTitle: c.course.title,
        issueDate: c.issueDate.toISOString(),
        expiryDate: c.expiryDate.toISOString(),
        status: c.status,
        score: c.score,
        hasPrevious: Boolean(c.previousCertId),
      }))}
      isLeaderOrAdmin={leaderView}
      canMutate={!isAuditor(user)}
    />
  );
}
