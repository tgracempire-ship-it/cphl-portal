import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageSafety, isAuditor } from "@/lib/rbac";
import { SafetyClient } from "@/components/portal/safety-client";

export const dynamic = "force-dynamic";

export default async function SafetyPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [incidents, projects, users] = await Promise.all([
    prisma.incident.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        reporter: { select: { fullName: true } },
        linkedProject: { select: { id: true, code: true, title: true } },
        capas: {
          include: { owner: { select: { fullName: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    prisma.project.findMany({
      select: { id: true, code: true, title: true },
      orderBy: { code: "asc" },
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, fullName: true },
      orderBy: { fullName: "asc" },
    }),
  ]);

  const visible =
    user.role === "GENERAL_USER"
      ? incidents.filter((i) => i.reporterId === user.id)
      : incidents;

  return (
    <SafetyClient
      incidents={visible.map((i) => ({
        id: i.id,
        referenceCode: i.referenceCode,
        type: i.type,
        severity: i.severity,
        title: i.title,
        description: i.description,
        locationArea: i.locationArea,
        status: i.status,
        occurredAt: i.occurredAt.toISOString(),
        reporterName: i.reporter.fullName,
        linkedProject: i.linkedProject,
        capas: i.capas.map((c) => ({
          id: c.id,
          actionType: c.actionType,
          title: c.title,
          ownerName: c.owner.fullName,
          dueDate: c.dueDate ? c.dueDate.toISOString() : null,
          status: c.status,
        })),
      }))}
      projects={projects}
      users={users}
      canReport={!isAuditor(user)}
      canManageCapa={canManageSafety(user)}
    />
  );
}
