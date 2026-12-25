import { prisma } from "./db";
import type { AuthUser } from "./rbac";

export interface AuditInput {
  actor: Pick<AuthUser, "id" | "email" | "role"> | null;
  action: string;
  entityType: string;
  entityId: string;
  previousState?: unknown;
  newState?: unknown;
  metadata?: unknown;
}

export async function writeAuditLog(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actor?.id ?? null,
        actorEmail: input.actor?.email ?? "system@cphl.local",
        actorRole: input.actor?.role ?? "SYSTEM",
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        previousState:
          input.previousState !== undefined
            ? JSON.stringify(input.previousState)
            : null,
        newState:
          input.newState !== undefined ? JSON.stringify(input.newState) : null,
        metadata:
          input.metadata !== undefined ? JSON.stringify(input.metadata) : null,
      },
    });
  } catch (err) {
    console.error("[audit] Failed to write audit log:", err);
  }
}
