import { prisma } from "@/lib/db";

export async function load() {
  const items = await prisma.announcement
    .findMany({
      where: { isPublic: true },
      orderBy: { publishedAt: "desc" },
      select: {
        id: true,
        title: true,
        summary: true,
        body: true,
        category: true,
        publishedAt: true,
      },
    })
    .catch(() => []);
  return { items };
}
