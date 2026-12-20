import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canCloseProject,
} from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";

const reviewSchema = z.object({
  decision: z.enum([
    "COMMENT",
    "READY_FOR_REVIEW",
    "REVISIONS_REQUESTED",
    "APPROVED",
    "CLOSED",
  ]),
  feedback: z.string().min(2).max(2000),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id } = await params;
    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide review feedback." },
        { status: 400 }
      );
    }

    const { decision, feedback } = parsed.data;
    if (decision === "CLOSED" && !canCloseProject(user, project)) {
      throw new AuthorizationError(
        "Only the project initiator (or unit Tier 2 Leader / SysAdmin) can close this project."
      );
    }

    const nextStatus =
      decision === "READY_FOR_REVIEW"
        ? "READY_FOR_REVIEW"
        : decision === "REVISIONS_REQUESTED"
        ? "REVISIONS_REQUESTED"
        : decision === "CLOSED"
        ? "CLOSED"
        : decision === "APPROVED"
        ? "READY_FOR_REVIEW"
        : project.status;

    const review = await prisma.$transaction(async (tx) => {
      const r = await tx.projectReview.create({
        data: {
          projectId: project.id,
          reviewerId: user.id,
          decision,
          feedback,
        },
        include: { reviewer: { select: { id: true, fullName: true, role: true } } },
      });
      await tx.project.update({
        where: { id: project.id },
        data: {
          status: nextStatus,
          ...(decision === "CLOSED" ? { closedAt: new Date() } : {}),
        },
      });
      return r;
    });

    await writeAuditLog({
      actor: user,
      action: decision === "CLOSED" ? "PROJECT_CLOSED" : "PROJECT_REVIEW_POSTED",
      entityType: "Project",
      entityId: project.id,
      previousState: { status: project.status },
      newState: { status: nextStatus, decision },
    });

    if (project.initiatorId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: project.initiatorId,
          title: `Project Update (${decision.replace(/_/g, " ")}): ${project.code}`,
          message: `${user.fullName}: ${feedback.slice(0, 120)}`,
          priority: decision === "READY_FOR_REVIEW" ? "HIGH" : "NORMAL",
          category: "PROJECT",
          linkUrl: `/projects/${project.id}`,
        },
      });
    }

    return NextResponse.json({ review, status: nextStatus }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to post review." }, { status: 500 });
  }
}
