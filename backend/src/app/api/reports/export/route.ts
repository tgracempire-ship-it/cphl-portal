import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canViewAuditLogs, canViewGradebook } from "@/lib/rbac";

function csvEscape(val: unknown): string {
  const str = String(val ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind") || "audit";

  const globalView = user.role === "SYSADMIN" || user.role === "AUDITOR";

  if (kind === "marks") {
    if (!canViewGradebook(user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const attempts = await prisma.quizAttempt.findMany({
      where: globalView
        ? undefined
        : {
            OR: [{ course: { unit: user.unit } }, { user: { unit: user.unit } }],
          },
      include: {
        user: { select: { fullName: true, email: true, unit: true } },
        course: { select: { code: true, title: true, unit: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 1000,
    });

    const header = [
      "Attempt Date",
      "Staff Name",
      "Email",
      "Staff Unit",
      "Course Code",
      "Course Title",
      "Course Unit",
      "Score (%)",
      "Result",
      "Track",
    ].join(",");

    const rows = attempts.map((a) =>
      [
        a.createdAt.toISOString(),
        a.user.fullName,
        a.user.email,
        a.user.unit,
        a.course.code,
        a.course.title,
        a.course.unit,
        a.score,
        a.passed ? "PASSED" : "FAILED",
        a.isRefresher ? "REFRESHER" : "FULL",
      ]
        .map(csvEscape)
        .join(","),
    );

    return new NextResponse([header, ...rows].join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="cphl-training-marks.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (kind === "certificates") {
    if (!canViewGradebook(user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const certs = await prisma.certificate.findMany({
      where: globalView
        ? undefined
        : {
            OR: [{ course: { unit: user.unit } }, { user: { unit: user.unit } }],
          },
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            unit: true,
            clearanceStatus: true,
          },
        },
        course: { select: { code: true, title: true, unit: true } },
      },
      orderBy: { expiryDate: "asc" },
    });
    const header = [
      "Certificate Code",
      "Staff Name",
      "Email",
      "Staff Unit",
      "Course Code",
      "Course Title",
      "Course Unit",
      "Issue Date",
      "Expiry Date",
      "Status",
      "Score (%)",
      "Clearance",
    ].join(",");
    const rows = certs.map((c) =>
      [
        c.certificateCode,
        c.user.fullName,
        c.user.email,
        c.user.unit,
        c.course.code,
        c.course.title,
        c.course.unit,
        c.issueDate.toISOString(),
        c.expiryDate.toISOString(),
        c.status,
        c.score,
        c.user.clearanceStatus,
      ]
        .map(csvEscape)
        .join(","),
    );
    return new NextResponse([header, ...rows].join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="cphl-certificates-compliance.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (!canViewAuditLogs(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const header = [
    "Timestamp",
    "Actor Email",
    "Actor Role",
    "Action",
    "Entity Type",
    "Entity ID",
    "Previous State",
    "New State",
  ].join(",");
  const rows = logs.map((l) =>
    [
      l.createdAt.toISOString(),
      l.actorEmail,
      l.actorRole,
      l.action,
      l.entityType,
      l.entityId,
      l.previousState ?? "",
      l.newState ?? "",
    ]
      .map(csvEscape)
      .join(","),
  );
  return new NextResponse([header, ...rows].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cphl-audit-trail.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
