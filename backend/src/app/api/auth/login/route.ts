import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  checkLoginRateLimit,
  createSession,
  resetLoginRateLimit,
  verifyPassword,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { syncCertificateAlerts } from "@/lib/certificates";

const loginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid email and password." },
        { status: 400 },
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const rateKey = `login:${email}`;
    if (!checkLoginRateLimit(rateKey)) {
      return NextResponse.json(
        {
          error: "Too many login attempts. Please try again in a few minutes.",
        },
        { status: 429 },
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (
      !user ||
      !user.isActive ||
      !verifyPassword(parsed.data.password, user.passwordHash)
    ) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    resetLoginRateLimit(rateKey);
    await createSession(user.id);

    // Opportunistically evaluate certificate expiry thresholds & escalations
    syncCertificateAlerts().catch(() => {});

    await writeAuditLog({
      actor: {
        id: user.id,
        email: user.email,
        role: user.role as "GENERAL_USER",
      },
      action: "USER_LOGIN",
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        unit: user.unit,
        clearanceStatus: user.clearanceStatus,
      },
    });
  } catch (err) {
    console.error("[login]", err);
    return NextResponse.json(
      { error: "Authentication service error." },
      { status: 500 },
    );
  }
}
