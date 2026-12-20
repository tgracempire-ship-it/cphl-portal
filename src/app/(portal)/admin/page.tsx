import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageAdmin } from "@/lib/rbac";
import { AdminClient } from "@/components/portal/admin-client";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canManageAdmin(user) && user.role !== "AUDITOR") {
    redirect("/dashboard");
  }

  const [users, docCount, projCount, certCount, auditCount] = await Promise.all(
    [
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
      prisma.document.count(),
      prisma.project.count(),
      prisma.certificate.count(),
      prisma.auditLog.count(),
    ],
  );

  return (
    <AdminClient
      users={users}
      canEdit={canManageAdmin(user)}
      stats={{
        users: users.length,
        documents: docCount,
        projects: projCount,
        certificates: certCount,
        auditLogs: auditCount,
      }}
    />
  );
}
