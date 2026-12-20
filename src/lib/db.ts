import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function resolveDatabaseUrl(): string | undefined {
  const envUrl = process.env.DATABASE_URL;
  // On Vercel serverless, the deployment filesystem is read-only.
  // If using the bundled SQLite demo DB, copy it once to writable /tmp.
  if (process.env.VERCEL === "1" && (!envUrl || envUrl.startsWith("file:"))) {
    const tmpPath = "/tmp/cphl-dev.db";
    if (!fs.existsSync(tmpPath)) {
      const candidates = [
        path.resolve(process.cwd(), "prisma", "dev.db"),
        path.resolve(process.cwd(), "dev.db"),
      ];
      for (const src of candidates) {
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, tmpPath);
          break;
        }
      }
    }
    return `file:${tmpPath}`;
  }
  return envUrl;
}

function createPrismaClient() {
  const url = resolveDatabaseUrl();
  return new PrismaClient({
    ...(url ? { datasources: { db: { url } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
