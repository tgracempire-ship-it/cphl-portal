import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { assertCanMutate, AuthorizationError, canManageSafety } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";

const createCapaSchema = z.object({
  actionType: z.enum(["CORRECTIVE", "PREVENTIVE"]),
  title: z.string().min(3).max(160),
  description: z.string().min(5).max(1000),
  ownerId: z.string().min(1),
  dueDate: z.string().optional().nullable(),
});

const patchCapaSchema = z.object({
  capaId: z.string().min(1),
  status: z.enum(["OPEN", "IN_PROGRESS", "VERIFIED", "CLOSED"]),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);
    if (!canManageSafety(user)) {
      throw new AuthorizationError("Only Safety unit members/leaders or SysAdmin can add CAPA actions.");
    }

    const { id } = await params;
    const incident = await prisma.incident.findUnique({ where: { id } });
    if (!incident) {
      return NextResponse.json({ error: "Incident not found." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = createCapaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid CAPA payload." }, { status: 400 });
    }

    const capa = await prisma.$transaction(async (tx) => {
      const c = await tx.capaAction.create({
        data: {
          incidentId: incident.id,
          actionType: parsed.data.actionType,
          title: parsed.data.title,
          description: parsed.data.description,
          ownerId: parsed.data.ownerId,
          dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
          status: "OPEN",
        },
        include: { owner: { select: { id: true, fullName: true } } },
      });
      await tx.incident.update({
        where: { id: incident.id },
        data: { status: "CAPA_IN_PROGRESS" },
      });
      return c;
    });

    await writeAuditLog({
      actor: user,
      action: "CAPA_CREATED",
      entityType: "Incident",
      entityId: incident.id,
      newState: { capaId: capa.id, actionType: capa.actionType, title: capa.title },
    });

    return NextResponse.json({ capa }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create CAPA." }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);
    if (!canManageSafety(user)) {
      throw new AuthorizationError("Only Safety unit members/leaders or SysAdmin can update CAPA status.");
    }

    const { id } = await params;
    const body = await req.json();
    const parsed = patchCapaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid CAPA status." }, { status: 400 });
    }

    const updated = await prisma.capaAction.updateMany({
      where: { id: parsed.data.capaId, incidentId: id },
      data: { status: parsed.data.status },
    });

    await writeAuditLog({
      actor: user,
      action: "CAPA_STATUS_UPDATED",
      entityType: "Incident",
      entityId: id,
      newState: { capaId: parsed.data.capaId, status: parsed.data.status },
    });

    return NextResponse.json({ updated: updated.count });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update CAPA." }, { status: 500 });
  }
}
