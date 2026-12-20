import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canCloseProject, isAuditor } from "@/lib/rbac";
import { ProjectDetailClient } from "@/components/portal/project-detail-client";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      initiator: { select: { fullName: true } },
      members: {
        include: {
          user: {
            select: { id: true, fullName: true, role: true, unit: true },
          },
        },
      },
      tasks: {
        orderBy: { createdAt: "asc" },
        include: { assignee: { select: { fullName: true } } },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { reviewer: { select: { fullName: true, role: true } } },
      },
    },
  });

  if (!project) notFound();
  if (
    user.role === "GENERAL_USER" &&
    project.initiatorId !== user.id &&
    !project.members.some((m) => m.userId === user.id)
  ) {
    redirect("/projects");
  }

  return (
    <ProjectDetailClient
      project={{
        id: project.id,
        code: project.code,
        title: project.title,
        description: project.description,
        unit: project.unit,
        status: project.status,
        priority: project.priority,
        externalWorkspaceUrl: project.externalWorkspaceUrl,
        dueDate: project.dueDate ? project.dueDate.toISOString() : null,
        closedAt: project.closedAt ? project.closedAt.toISOString() : null,
        initiatorName: project.initiator.fullName,
        members: project.members.map((m) => ({
          id: m.user.id,
          fullName: m.user.fullName,
          role: m.user.role,
          unit: m.user.unit,
        })),
        tasks: project.tasks.map((t) => ({
          id: t.id,
          parentId: t.parentId,
          title: t.title,
          isCompleted: t.isCompleted,
          assigneeName: t.assignee?.fullName ?? null,
        })),
        reviews: project.reviews.map((r) => ({
          id: r.id,
          decision: r.decision,
          feedback: r.feedback,
          reviewerName: r.reviewer.fullName,
          reviewerRole: r.reviewer.role,
          createdAt: r.createdAt.toISOString(),
        })),
      }}
      canMutate={!isAuditor(user)}
      canClose={canCloseProject(user, project)}
    />
  );
}
