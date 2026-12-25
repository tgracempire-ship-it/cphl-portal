import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./db";
import type { AuthUser, UserRole, UserUnit } from "./rbac";

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "cphl_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const SESSION_SECRET =
  process.env.SESSION_SECRET || "cphl-demo-hmac-key-replace-in-prod-2026";

function signStatelessSession(userId: string, expiresAtMs: number): string {
  const payload = `${userId}.${expiresAtMs}`;
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return `v1.${payload}.${sig}`;
}

function verifyStatelessSession(
  raw: string,
): { userId: string; expiresAtMs: number } | null {
  const parts = raw.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") return null;
  const [, userId, expStr, sig] = parts;
  const expiresAtMs = Number(expStr);
  if (!userId || !Number.isFinite(expiresAtMs) || expiresAtMs < Date.now()) {
    return null;
  }
  const expected = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(`${userId}.${expStr}`)
    .digest("base64url");
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return { userId, expiresAtMs };
  } catch {
    return null;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// Lightweight in-memory login rate limiter (per email/ip window)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(key, { count: 1, resetAt: now + 60_000 * 5 });
    return true;
  }
  if (entry.count >= 15) return false;
  entry.count += 1;
  return true;
}

export function resetLoginRateLimit(key: string): void {
  loginAttempts.delete(key);
}

export async function createSession(userId: string): Promise<string> {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const rawToken = signStatelessSession(userId, expiresAt.getTime());
  const tokenHash = hashToken(rawToken);

  try {
    await prisma.session.create({
      data: {
        tokenHash,
        userId,
        expiresAt,
      },
    });
  } catch {
    // Fallback if serverless cold instance has read-only/transient session table
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return rawToken;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    await prisma.session.deleteMany({ where: { tokenHash } }).catch(() => {});
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const tokenHash = hashToken(rawToken);
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (session) {
      if (session.expiresAt.getTime() < Date.now()) {
        await prisma.session
          .deleteMany({ where: { id: session.id } })
          .catch(() => {});
        return null;
      }
      if (!session.user.isActive) return null;
      return {
        id: session.user.id,
        email: session.user.email,
        fullName: session.user.fullName,
        title: session.user.title,
        role: session.user.role as UserRole,
        unit: session.user.unit as UserUnit,
        clearanceStatus: session.user.clearanceStatus,
        isActive: session.user.isActive,
      };
    }

    // Stateless signed fallback for ephemeral Vercel SQLite instances
    const verified = verifyStatelessSession(rawToken);
    if (!verified) return null;
    const user = await prisma.user.findUnique({
      where: { id: verified.userId },
    });
    if (!user || !user.isActive) return null;

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      title: user.title,
      role: user.role as UserRole,
      unit: user.unit as UserUnit,
      clearanceStatus: user.clearanceStatus,
      isActive: user.isActive,
    };
  } catch {
    return null;
  }
}
