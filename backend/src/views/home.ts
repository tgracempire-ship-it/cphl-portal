import { prisma } from "@/lib/db";

export async function load() {
  const announcements = await prisma.announcement
    .findMany({
      where: { isPublic: true },
      orderBy: { publishedAt: "desc" },
      take: 3,
      select: {
        id: true,
        title: true,
        summary: true,
        category: true,
        publishedAt: true,
      },
    })
    .catch(() => []);
  return { announcements };
}
