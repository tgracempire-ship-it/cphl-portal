import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canAssignToRole,
  canCreateProject,
} from "@/lib/rbac";
import { isValidGoogleWorkspaceUrl } from "@/lib/utils";
import { writeAuditLog } from "@/lib/audit";

const createProjectSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().min(5).max(2000),
  unit: z.enum(["QMS", "SAFETY", "GENERAL"]).default("GENERAL"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  externalWorkspaceUrl: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  memberIds: z.array(z.string()).optional().default([]),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      initiator: { select: { id: true, fullName: true, role: true } },
      members: {
        include: { user: { select: { id: true, fullName: true, role: true, unit: true } } },
      },
      _count: { select: { tasks: true, reviews: true } },
    },
  });

  // General users see projects assigned to them or initiated by them
  const visible =
    user.role === "GENERAL_USER"
      ? projects.filter(
          (p) =>
            p.initiatorId === user.id ||
            p.members.some((m) => m.userId === user.id)
        )
      : projects;

  return NextResponse.json({ projects: visible });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    if (!canCreateProject(user)) {
      throw new AuthorizationError(
        "Only Tier 2 Members, Tier 2 Leaders, or SysAdmin can create projects."
      );
    }

    const body = await req.json();
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid project payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const url = parsed.data.externalWorkspaceUrl?.trim() || null;
    if (url && !isValidGoogleWorkspaceUrl(url)) {
      return NextResponse.json(
        {
          error:
            "External workspace URL must be a valid https://docs.google.com, sheets.google.com, or drive.google.com link.",
        },
        { status: 400 }
      );
    }

    // Validate assignee permissions server-side
    const targetUsers =
      parsed.data.memberIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: parsed.data.memberIds }, isActive: true },
          })
        : [];

    for (const target of targetUsers) {
      if (!canAssignToRole(user, target.role)) {
        throw new AuthorizationError(
          `Your role (${user.role}) cannot assign projects to ${target.fullName} (${target.role}).`
        );
      }
    }

    const count = await prisma.project.count();
    const code = `PRJ-${parsed.data.unit}-${new Date().getFullYear()}-${String(count + 1).padStart(2, "0")}`;

    const project = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          code,
          title: parsed.data.title,
          description: parsed.data.description,
          unit: parsed.data.unit,
          priority: parsed.data.priority,
          externalWorkspaceUrl: url,
          dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
          initiatorId: user.id,
          status: "OPEN",
        },
      });

      for (const target of targetUsers) {
        await tx.projectMember.create({
          data: { projectId: created.id, userId: target.id, role: "ASSIGNEE" },
        });
        await tx.notification.create({
          data: {
            userId: target.id,
            title: `New Project Assigned: ${code}`,
            message: `${user.fullName} assigned you to "${parsed.data.title}".`,
            priority: parsed.data.priority === "CRITICAL" ? "URGENT" : "NORMAL",
            category: "PROJECT",
            linkUrl: `/projects/${created.id}`,
          },
        });
      }

      return created;
    });

    await writeAuditLog({
      actor: user,
      action: "PROJECT_CREATED",
      entityType: "Project",
      entityId: project.id,
      newState: { code: project.code, title: project.title, unit: project.unit },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[projects POST]", err);
    return NextResponse.json({ error: "Failed to create project." }, { status: 500 });
  }
}
