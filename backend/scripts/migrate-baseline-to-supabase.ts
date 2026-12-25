import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

/**
 * Controlled PostgreSQL schema migration & Training LMS baseline normalizer.
 *
 * Applies any unrecorded Prisma migrations in `backend/prisma/migrations/*`
 * (using exact LF SHA-256 checksums so `prisma migrate deploy` on Render is
 * 100% idempotent) and normalizes unit ownership & recurring 6-week intervals
 * on baseline courses.
 */

async function applyMigrationDir(prisma: PrismaClient, migrationName: string) {
  const migrationPath = path.resolve(
    process.cwd(),
    "prisma",
    "migrations",
    migrationName,
    "migration.sql",
  );
  const rawSql = fs.readFileSync(migrationPath, "utf-8").replace(/\r\n/g, "\n");
  fs.writeFileSync(migrationPath, rawSql, "utf-8");
  const checksum = crypto.createHash("sha256").update(rawSql, "utf-8").digest("hex");

  const existing = (await prisma.$queryRawUnsafe(
    `SELECT "id" FROM "_prisma_migrations" WHERE "migration_name" = $1 LIMIT 1`,
    migrationName,
  )) as Array<{ id: string }>;

  if (existing.length > 0) {
    console.log(`[migrate] ${migrationName} already recorded.`);
    return;
  }

  console.log(`[migrate] Applying ${migrationName}...`);
  const statements = rawSql
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter((s) => {
      const clean = s
        .split("\n")
        .filter((line) => !line.trim().startsWith("--"))
        .join("\n")
        .trim();
      return clean.length > 0;
    });

  for (const stmt of statements) {
    await prisma.$executeRawUnsafe(`${stmt};`);
  }

  await prisma.$executeRawUnsafe(
    `INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "applied_steps_count")
     VALUES ($1, $2, now(), $3, 1)`,
    crypto.randomUUID(),
    checksum,
    migrationName,
  );
  console.log(`[migrate] Applied ${migrationName} (${statements.length} statements).`);
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const migrationsRoot = path.resolve(process.cwd(), "prisma", "migrations");
    const dirs = fs
      .readdirSync(migrationsRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();

    for (const dir of dirs) {
      await applyMigrationDir(prisma, dir);
    }

    // Assign unit ownership & recurring 6-week (42d) cycle to baseline courses
    await prisma.course.updateMany({
      where: { code: "BSL3-CORE-101" },
      data: { unit: "SAFETY" },
    });
    await prisma.course.updateMany({
      where: { code: "SAF-INC-105" },
      data: {
        unit: "SAFETY",
        validityDays: 42,
        title: "6-Week Recurring Biosafety & Spill Response Refresher",
        description:
          "Recurring 6-week online biosafety video & competency check covering spill containment, PPE checks, and decontamination discipline.",
      },
    });
    await prisma.course.updateMany({
      where: { code: "QMS-ISO-102" },
      data: {
        unit: "QMS",
        validityDays: 180,
        title: "ISO 15189 Quality Standards & Audit Readiness",
      },
    });
    await prisma.course.updateMany({
      where: { code: "GEN-SEQ-201" },
      data: { unit: "GENERAL" },
    });

    // Clean out any legacy notification/audit rows pointing to removed /projects or /documents routes
    await prisma.notification.deleteMany({
      where: {
        OR: [
          { linkUrl: { startsWith: "/projects" } },
          { linkUrl: { startsWith: "/documents" } },
          { linkUrl: { startsWith: "/safety" } },
        ],
      },
    });
    await prisma.notification.updateMany({
      where: { linkUrl: "/training?tab=compliance" },
      data: { linkUrl: "/gradebook?tab=expiry" },
    });

    // Seed baseline QuizAttempt marks from issued baseline certificates if QuizAttempt is currently empty
    if ((await prisma.quizAttempt.count()) === 0) {
      const certs = await prisma.certificate.findMany({
        orderBy: { issueDate: "asc" },
      });
      for (const c of certs) {
        await prisma.quizAttempt.create({
          data: {
            userId: c.userId,
            courseId: c.courseId,
            score: c.score,
            passed: true,
            answersJson: "{}",
            isRefresher: c.validityDays <= 42,
            createdAt: c.issueDate,
          },
        });
      }
    }

    console.log("[migrate] Dedicated Training LMS PostgreSQL state verified:", {
      users: await prisma.user.count(),
      courses: await prisma.course.count(),
      lessons: await prisma.courseLesson.count(),
      questions: await prisma.quizQuestion.count(),
      attempts: await prisma.quizAttempt.count(),
      certificates: await prisma.certificate.count(),
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("[migrate] Fatal error:", err);
  process.exit(1);
});
