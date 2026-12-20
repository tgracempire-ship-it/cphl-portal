import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { assertCanMutate, AuthorizationError } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";

const incidentSchema = z.object({
  type: z.enum(["INCIDENT", "NEAR_MISS"]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  title: z.string().min(4).max(160),
  description: z.string().min(10).max(2000),
  locationArea: z.string().min(2).max(160),
  linkedProjectId: z.string().optional().nullable(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const incidents = await prisma.incident.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      reporter: { select: { id: true, fullName: true, role: true, unit: true } },
      linkedProject: { select: { id: true, code: true, title: true } },
      capas: {
        include: { owner: { select: { id: true, fullName: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  // General users see their own reported incidents; Safety/Leaders/Admin/Auditor see all
  const visible =
    user.role === "GENERAL_USER"
      ? incidents.filter((i) => i.reporterId === user.id)
      : incidents;

  return NextResponse.json({ incidents: visible });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const body = await req.json();
    const parsed = incidentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete all required fields.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const count = await prisma.incident.count();
    const referenceCode = `SAF-${new Date().getFullYear()}-${String(count + 42).padStart(4, "0")}`;

    const incident = await prisma.incident.create({
      data: {
        referenceCode,
        type: parsed.data.type,
        severity: parsed.data.severity,
        title: parsed.data.title,
        description: parsed.data.description,
        locationArea: parsed.data.locationArea,
        linkedProjectId: parsed.data.linkedProjectId || null,
        reporterId: user.id,
        status: "OPEN",
      },
    });

    // Notify Safety Leads
    const safetyLeads = await prisma.user.findMany({
      where: { role: "TIER2_LEADER", unit: "SAFETY", isActive: true },
    });
    for (const lead of safetyLeads) {
      await prisma.notification.create({
        data: {
          userId: lead.id,
          title: `New ${parsed.data.type.replace("_", " ")} (${parsed.data.severity}): ${referenceCode}`,
          message: `${user.fullName} reported: ${parsed.data.title}`,
          priority:
            parsed.data.severity === "CRITICAL" || parsed.data.severity === "HIGH"
              ? "URGENT"
              : "HIGH",
          category: "SAFETY",
          linkUrl: "/safety",
        },
      });
    }

    await writeAuditLog({
      actor: user,
      action: "INCIDENT_REPORTED",
      entityType: "Incident",
      entityId: incident.id,
      newState: { referenceCode, type: incident.type, severity: incident.severity },
    });

    return NextResponse.json({ incident }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to log incident." }, { status: 500 });
  }
}
