import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAuditor } from "@/lib/rbac";
import { safeJsonParse } from "@/lib/utils";
import { CourseViewerClient } from "@/components/portal/course-viewer-client";

export const dynamic = "force-dynamic";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      lessons: { orderBy: { orderIndex: "asc" } },
      questions: true,
    },
  });

  if (!course) notFound();

  return (
    <CourseViewerClient
      course={{
        id: course.id,
        code: course.code,
        title: course.title,
        description: course.description,
        passingScore: course.passingScore,
        validityDays: course.validityDays,
        hasRefresherTrack: course.hasRefresherTrack,
        refresherMinutes: course.refresherMinutes,
        lessons: course.lessons.map((l) => ({
          id: l.id,
          orderIndex: l.orderIndex,
          title: l.title,
          contentType: l.contentType,
          contentBody: l.contentBody,
          disableDownload: l.disableDownload,
          durationMinutes: l.durationMinutes,
        })),
        questions: course.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          options: safeJsonParse<string[]>(q.optionsJson, []),
          isRefresher: q.isRefresher,
        })),
      }}
      viewerLabel={`${user.fullName} (${user.email}) · ${new Date().toISOString().slice(0, 10)}`}
      canMutate={!isAuditor(user)}
    />
  );
}
