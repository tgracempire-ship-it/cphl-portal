import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canApproveUnitDocument,
  canEditUnitDocument,
} from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";

const statusSchema = z.object({
  status: z.enum([
    "SUBMITTED",
    "UNDER_REVIEW",
    "REVISIONS_REQUESTED",
    "APPROVED",
  ]),
  note: z.string().max(500).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id } = await params;
    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
    }

    const nextStatus = parsed.data.status;
    if (nextStatus === "APPROVED" && !canApproveUnitDocument(user, doc.unit)) {
      throw new AuthorizationError(
        `Only the ${doc.unit} Tier 2 Leader or SysAdmin can approve this document.`
      );
    }
    if (!canEditUnitDocument(user, doc.unit)) {
      throw new AuthorizationError("Insufficient unit permissions.");
    }

    const updated = await prisma.document.update({
      where: { id: doc.id },
      data: { status: nextStatus },
    });

    await writeAuditLog({
      actor: user,
      action:
        nextStatus === "APPROVED"
          ? "DOCUMENT_APPROVED"
          : "DOCUMENT_STATUS_CHANGED",
      entityType: "Document",
      entityId: doc.id,
      previousState: { status: doc.status },
      newState: { status: nextStatus, note: parsed.data.note },
    });

    if (doc.uploaderId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: doc.uploaderId,
          title: `Document ${nextStatus.replace(/_/g, " ")}: ${doc.docNumber}`,
          message: `${user.fullName} updated "${doc.title}" to ${nextStatus.replace(/_/g, " ")}.`,
          priority: nextStatus === "REVISIONS_REQUESTED" ? "HIGH" : "NORMAL",
          category: "DOCUMENT",
          linkUrl: `/documents/${doc.id}`,
        },
      });
    }

    return NextResponse.json({ document: updated });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update document status." }, { status: 500 });
  }
}
