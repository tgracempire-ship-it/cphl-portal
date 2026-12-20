import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canViewUnitDocument } from "@/lib/rbac";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const [documents, projects, courses, announcements] = await Promise.all([
    prisma.document.findMany({
      where: {
        OR: [
          { title: { contains: q } },
          { docNumber: { contains: q } },
        ],
      },
      take: 10,
      select: { id: true, title: true, docNumber: true, unit: true, status: true },
    }),
    prisma.project.findMany({
      where: {
        OR: [
          { title: { contains: q } },
          { code: { contains: q } },
        ],
      },
      take: 8,
      select: { id: true, title: true, code: true, unit: true, status: true },
    }),
    prisma.course.findMany({
      where: {
        OR: [
          { title: { contains: q } },
          { code: { contains: q } },
        ],
      },
      take: 8,
      select: { id: true, title: true, code: true, category: true },
    }),
    prisma.announcement.findMany({
      where: {
        OR: [
          { title: { contains: q } },
          { summary: { contains: q } },
        ],
      },
      take: 6,
      select: { id: true, title: true, category: true },
    }),
  ]);

  const permittedDocs = documents.filter((d) => canViewUnitDocument(user, d.unit));

  const results = [
    ...permittedDocs.map((d) => ({
      type: "Document",
      id: d.id,
      title: `${d.docNumber} · ${d.title}`,
      subtitle: `${d.unit} · ${d.status.replace(/_/g, " ")}`,
      href: `/documents/${d.id}`,
    })),
    ...projects.map((p) => ({
      type: "Project",
      id: p.id,
      title: `${p.code} · ${p.title}`,
      subtitle: `${p.unit} · ${p.status.replace(/_/g, " ")}`,
      href: `/projects/${p.id}`,
    })),
    ...courses.map((c) => ({
      type: "Course",
      id: c.id,
      title: `${c.code} · ${c.title}`,
      subtitle: c.category,
      href: `/training/${c.id}`,
    })),
    ...announcements.map((a) => ({
      type: "Announcement",
      id: a.id,
      title: a.title,
      subtitle: a.category.replace(/_/g, " "),
      href: `/dashboard`,
    })),
  ];

  return NextResponse.json({ results });
}
