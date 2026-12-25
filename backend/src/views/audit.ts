import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canViewAuditLogs } from "@/lib/rbac";
import { redirect } from "./errors";
export async function load() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canViewAuditLogs(user)) {
    redirect("/dashboard");
  }

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 120,
  });

  return { logs };
}
