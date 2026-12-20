import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canAssignToRole, canCreateProject } from "@/lib/rbac";
import { ProjectsClient } from "@/components/portal/projects-client";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [projects, allUsers] = await Promise.all([
    prisma.project.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        initiator: { select: { fullName: true } },
        members: true,
        _count: { select: { tasks: true } },
      },
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, fullName: true, role: true, unit: true },
      orderBy: { fullName: "asc" },
    }),
  ]);

  const visible =
    user.role === "GENERAL_USER"
      ? projects.filter(
          (p) =>
            p.initiatorId === user.id ||
            p.members.some((m) => m.userId === user.id),
        )
      : projects;

  const assignableUsers = allUsers.filter(
    (u) => u.id !== user.id && canAssignToRole(user, u.role),
  );

  return (
    <ProjectsClient
      initialProjects={visible.map((p) => ({
        id: p.id,
        code: p.code,
        title: p.title,
        description: p.description,
        unit: p.unit,
        status: p.status,
        priority: p.priority,
        externalWorkspaceUrl: p.externalWorkspaceUrl,
        dueDate: p.dueDate ? p.dueDate.toISOString() : null,
        initiatorName: p.initiator.fullName,
        memberCount: p.members.length,
        taskCount: p._count.tasks,
      }))}
      canCreate={canCreateProject(user)}
      assignableUsers={assignableUsers}
      defaultUnit={user.unit}
    />
  );
}
