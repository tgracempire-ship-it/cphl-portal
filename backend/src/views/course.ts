import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageUnitTraining, isAuditor } from "@/lib/rbac";
import { safeJsonParse } from "@/lib/utils";
import { redirect, notFound } from "./errors";

export async function load({ params }: { params: Promise<{ id: string }> }) {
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

  const canEditCourse = canManageUnitTraining(user, course.unit);
  if (!course.isPublished && !canEditCourse && !isAuditor(user)) {
    notFound();
  }

  return {
    course: {
      id: course.id,
      code: course.code,
      title: course.title,
      description: course.description,
      unit: course.unit,
      passingScore: course.passingScore,
      validityDays: course.validityDays,
      hasRefresherTrack: course.hasRefresherTrack,
      refresherMinutes: course.refresherMinutes,
      isPublished: course.isPublished,
      lessons: course.lessons.map((l) => ({
        id: l.id,
        orderIndex: l.orderIndex,
        title: l.title,
        contentType: l.contentType,
        contentBody: l.contentBody,
        mediaUrl: l.mediaUrl,
        storageKey: l.storageKey,
        fileName: l.fileName,
        mimeType: l.mimeType,
        sizeBytes: l.sizeBytes,
        disableDownload: l.disableDownload,
        durationMinutes: l.durationMinutes,
      })),
      questions: course.questions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: safeJsonParse<string[]>(q.optionsJson, []),
        isRefresher: q.isRefresher,
      })),
    },
    viewerLabel: `${user.fullName} (${user.email}) · ${new Date().toISOString().slice(0, 10)}`,
    canMutate: !isAuditor(user),
    canEditCourse,
  };
}
