import { NextResponse } from "next/server";
import { destroySession, getCurrentUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

export async function POST() {
  const user = await getCurrentUser();
  if (user) {
    await writeAuditLog({
      actor: user,
      action: "USER_LOGOUT",
      entityType: "User",
      entityId: user.id,
    });
  }
  await destroySession();
  return NextResponse.json({ ok: true });
}
