import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canCloseProject,
} from "@/lib/rbac";
import { isValidGoogleWorkspaceUrl } from "@/lib/utils";
import { writeAuditLog } from "@/lib/audit";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      initiator: { select: { id: true, fullName: true, role: true, email: true } },
      members: {
        include: {
          user: { select: { id: true, fullName: true, role: true, unit: true } },
        },
      },
      tasks: {
        orderBy: { createdAt: "asc" },
        include: {
          assignee: { select: { id: true, fullName: true } },
        },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: {
          reviewer: { select: { id: true, fullName: true, role: true } },
        },
      },
      incidents: {
        select: { id: true, referenceCode: true, title: true, severity: true, status: true },
      },
    },
  });

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  if (
    user.role === "GENERAL_USER" &&
    project.initiatorId !== user.id &&
    !project.members.some((m) => m.userId === user.id)
  ) {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  return NextResponse.json({ project });
}

const patchProjectSchema = z.object({
  externalWorkspaceUrl: z.string().optional().nullable(),
  status: z
    .enum(["OPEN", "IN_PROGRESS", "READY_FOR_REVIEW", "REVISIONS_REQUESTED", "CLOSED"])
    .optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id } = await params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: { members: true },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = patchProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }

    const nextUrl =
      parsed.data.externalWorkspaceUrl !== undefined
        ? parsed.data.externalWorkspaceUrl?.trim() || null
        : project.externalWorkspaceUrl;

    if (nextUrl && !isValidGoogleWorkspaceUrl(nextUrl)) {
      return NextResponse.json(
        { error: "Workspace URL must be a valid https://docs.google.com, sheets.google.com, or drive.google.com URL." },
        { status: 400 }
      );
    }

    const nextStatus = parsed.data.status ?? project.status;
    if (nextStatus === "CLOSED" && !canCloseProject(user, project)) {
      throw new AuthorizationError(
        "Only the project initiator (or unit Tier 2 Leader / SysAdmin) can explicitly close this project."
      );
    }

    const updated = await prisma.project.update({
      where: { id: project.id },
      data: {
        externalWorkspaceUrl: nextUrl,
        status: nextStatus,
        ...(nextStatus === "CLOSED" ? { closedAt: new Date() } : {}),
      },
    });

    await writeAuditLog({
      actor: user,
      action: nextStatus === "CLOSED" ? "PROJECT_CLOSED" : "PROJECT_UPDATED",
      entityType: "Project",
      entityId: project.id,
      previousState: { status: project.status, externalWorkspaceUrl: project.externalWorkspaceUrl },
      newState: { status: nextStatus, externalWorkspaceUrl: nextUrl },
    });

    return NextResponse.json({ project: updated });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update project." }, { status: 500 });
  }
}
