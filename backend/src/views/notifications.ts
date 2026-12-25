import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAuditor } from "@/lib/rbac";
import { redirect } from "./errors";
export async function load() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: [{ isRead: "asc" }, { createdAt: "desc" }],
    take: 50,
  });

  return {
    notifications: notifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      priority: n.priority,
      category: n.category,
      linkUrl: n.linkUrl,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    })),
    canMutate: !isAuditor(user),
  };
}
