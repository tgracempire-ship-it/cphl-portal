import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canViewAuditLogs } from "@/lib/rbac";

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
  if (!canViewAuditLogs(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind") || "audit";

  if (kind === "certificates") {
    const certs = await prisma.certificate.findMany({
      include: {
        user: { select: { fullName: true, email: true, unit: true, clearanceStatus: true } },
        course: { select: { code: true, title: true } },
      },
      orderBy: { expiryDate: "asc" },
    });
    const header = [
      "Certificate Code",
      "Staff Name",
      "Email",
      "Unit",
      "Course Code",
      "Course Title",
      "Issue Date",
      "Expiry Date",
      "Status",
      "Score",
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
        c.issueDate.toISOString(),
        c.expiryDate.toISOString(),
        c.status,
        c.score,
        c.user.clearanceStatus,
      ]
        .map(csvEscape)
        .join(",")
    );
    return new NextResponse([header, ...rows].join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="cphl-certificates-compliance.csv"`,
      },
    });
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
      .join(",")
  );
  return new NextResponse([header, ...rows].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cphl-audit-trail.csv"`,
    },
  });
}
