import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canAccessTrainingStudio } from "@/lib/rbac";
import { safeJsonParse } from "@/lib/utils";
import { redirect } from "./errors";

export async function load() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canAccessTrainingStudio(user)) {
    redirect("/dashboard");
  }

  const permittedUnits =
    user.role === "SYSADMIN" ? ["SAFETY", "QMS", "GENERAL"] : [user.unit];

  const courses = await prisma.course.findMany({
    where: { unit: { in: permittedUnits } },
    include: {
      lessons: { orderBy: { orderIndex: "asc" } },
      questions: { orderBy: { id: "asc" } },
    },
    orderBy: [{ unit: "asc" }, { code: "asc" }],
  });

  return {
    user,
    permittedUnits,
    courses: courses.map((c) => ({
      id: c.id,
      code: c.code,
      title: c.title,
      description: c.description,
      unit: c.unit,
      category: c.category,
      validityDays: c.validityDays,
      passingScore: c.passingScore,
      maxRetakes: c.maxRetakes,
      durationMinutes: c.durationMinutes,
      hasRefresherTrack: c.hasRefresherTrack,
      refresherMinutes: c.refresherMinutes,
      isPublished: c.isPublished,
      lessons: c.lessons.map((l) => ({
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
      questions: c.questions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: safeJsonParse<string[]>(q.optionsJson, []),
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        isRefresher: q.isRefresher,
      })),
    })),
  };
}
