import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canManageAdmin,
} from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";

const patchUserSchema = z.object({
  userId: z.string().min(1),
  role: z
    .enum([
      "GENERAL_USER",
      "TIER2_MEMBER",
      "TIER2_LEADER",
      "SYSADMIN",
      "AUDITOR",
    ])
    .optional(),
  unit: z.enum(["GENERAL", "QMS", "SAFETY"]).optional(),
  isActive: z.boolean().optional(),
  clearanceStatus: z
    .enum(["CLEARED", "PENDING_RETRAINING", "RESTRICTED"])
    .optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageAdmin(user) && user.role !== "AUDITOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
    select: {
      id: true,
      email: true,
      fullName: true,
      title: true,
      role: true,
      unit: true,
      clearanceStatus: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ users });
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);
    if (!canManageAdmin(user)) {
      throw new AuthorizationError(
        "Only SysAdmin can modify user roles or status.",
      );
    }

    const body = await req.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload." },
        { status: 400 },
      );
    }

    const existing = await prisma.user.findUnique({
      where: { id: parsed.data.userId },
    });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.role ? { role: parsed.data.role } : {}),
        ...(parsed.data.unit ? { unit: parsed.data.unit } : {}),
        ...(parsed.data.isActive !== undefined
          ? { isActive: parsed.data.isActive }
          : {}),
        ...(parsed.data.clearanceStatus
          ? { clearanceStatus: parsed.data.clearanceStatus }
          : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        unit: true,
        clearanceStatus: true,
        isActive: true,
      },
    });

    await writeAuditLog({
      actor: user,
      action: "USER_ROLE_OR_STATUS_UPDATED",
      entityType: "User",
      entityId: existing.id,
      previousState: {
        role: existing.role,
        unit: existing.unit,
        isActive: existing.isActive,
        clearanceStatus: existing.clearanceStatus,
      },
      newState: {
        role: updated.role,
        unit: updated.unit,
        isActive: updated.isActive,
        clearanceStatus: updated.clearanceStatus,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update user." },
      { status: 500 },
    );
  }
}
