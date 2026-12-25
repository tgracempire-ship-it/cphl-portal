import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canViewGradebook } from "@/lib/rbac";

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

  const globalCertView = user.role === "SYSADMIN" || user.role === "AUDITOR";
  const unitCertView = canViewGradebook(user);

  const [courses, programs, certificates, announcements] = await Promise.all([
    prisma.course.findMany({
      where: {
        ...(user.role === "GENERAL_USER" || user.role === "TIER2_MEMBER"
          ? { isPublished: true }
          : {}),
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { code: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 10,
      select: {
        id: true,
        title: true,
        code: true,
        unit: true,
        category: true,
        validityDays: true,
      },
    }),
    prisma.program.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { code: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 6,
      select: { id: true, name: true, code: true },
    }),
    prisma.certificate.findMany({
      where: {
        ...(globalCertView
          ? {}
          : unitCertView
            ? {
                OR: [
                  { userId: user.id },
                  { course: { unit: user.unit } },
                  { user: { unit: user.unit } },
                ],
              }
            : { userId: user.id }),
        OR: [
          { certificateCode: { contains: q, mode: "insensitive" } },
          { user: { fullName: { contains: q, mode: "insensitive" } } },
        ],
      },
      take: 6,
      include: {
        user: { select: { fullName: true } },
        course: { select: { code: true } },
      },
    }),
    prisma.announcement.findMany({
      where: {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { summary: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 5,
      select: { id: true, title: true, category: true },
    }),
  ]);

  const results = [
    ...courses.map((c) => ({
      type: "Course",
      id: c.id,
      title: `${c.code} · ${c.title}`,
      subtitle: `${c.unit} · ${c.validityDays}d cycle`,
      href: `/training/${c.id}`,
    })),
    ...programs.map((p) => ({
      type: "Program",
      id: p.id,
      title: `${p.code} · ${p.name}`,
      subtitle: "Competency Program",
      href: `/training?tab=programs`,
    })),
    ...certificates.map((cert) => ({
      type: "Certificate",
      id: cert.id,
      title: `${cert.certificateCode} · ${cert.user.fullName}`,
      subtitle: `${cert.course.code} · ${cert.status.replace(/_/g, " ")}`,
      href: unitCertView ? `/gradebook?tab=expiry` : `/training?tab=certificates`,
    })),
    ...announcements.map((a) => ({
      type: "Notice",
      id: a.id,
      title: a.title,
      subtitle: a.category.replace(/_/g, " "),
      href: `/dashboard`,
    })),
  ];

  return NextResponse.json({ results });
}
