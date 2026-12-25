import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "./errors";
export async function load() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });
  return { user, unreadCount };
}
