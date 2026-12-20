import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomUUID, scryptSync } from "node:crypto";
import path from "node:path";

test("assessment renews a certificate while preserving its predecessor", async ({
  page,
}) => {
  // An isolated learner and neutral demonstration course protect the seeded role scenarios.
  const db = new PrismaClient({
    datasources: {
      db: {
        url: `file:${path.resolve("prisma/dev.db").replaceAll("\\", "/")}`,
      },
    },
  });
  const fixture = randomUUID().slice(0, 8);
  const email = `e2e-${fixture}@cphl.demo`;
  const password = "CphlDemo!2026";
  const salt = randomUUID();
  const learner = await db.user.create({
    data: {
      email,
      fullName: "Demonstration Learner",
      passwordHash: `${salt}:${scryptSync(password, salt, 64).toString("hex")}`,
      role: "GENERAL_USER",
      unit: "GENERAL",
    },
  });
  const course = await db.course.create({
    data: {
      code: `E2E-${fixture}`,
      title: "Demonstration digital orientation",
      description:
        "Neutral interface regression fixture. No laboratory procedures.",
      validityDays: 90,
      lessons: {
        create: {
          orderIndex: 1,
          title: "Using this demonstration",
          contentBody:
            "This is an interface regression fixture, not an operational course.",
          disableDownload: true,
        },
      },
      questions: {
        create: {
          prompt: "Which option identifies this as a demonstration?",
          optionsJson: JSON.stringify([
            "Demonstration",
            "Operational instruction",
          ]),
          correctIndex: 0,
        },
      },
    },
  });
  const previous = await db.certificate.create({
    data: {
      certificateCode: `E2E-OLD-${fixture}`,
      userId: learner.id,
      courseId: course.id,
      validityDays: 90,
      expiryDate: new Date(Date.now() - 86400000),
      issueDate: new Date(Date.now() - 91 * 86400000),
      status: "EXPIRED",
      score: 100,
    },
  });
  try {
    const login = await page.request.post("/api/auth/login", {
      data: { email, password },
    });
    expect(login.ok()).toBeTruthy();
    await page.goto(`/training/${course.id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      course.title,
    );
    await page
      .getByRole("radio", { name: "Demonstration", exact: true })
      .check();
    await page.getByRole("button", { name: "Submit Assessment" }).click();
    await expect(page.getByText(/PASSED! E-Certificate Issued/)).toBeVisible();
    const certificates = await db.certificate.findMany({
      where: { userId: learner.id, courseId: course.id },
    });
    expect(certificates).toHaveLength(2);
    expect(certificates.find((c) => c.id === previous.id)?.status).toBe(
      "RENEWED",
    );
    expect(certificates.find((c) => c.id !== previous.id)).toMatchObject({
      previousCertId: previous.id,
      status: "VALID",
      score: 100,
    });
  } finally {
    await page.request.post("/api/auth/logout");
    // Delete only fixture-owned rows; production/demo history belonging to existing users is untouched.
    await db.certificate.updateMany({
      where: { userId: learner.id },
      data: { previousCertId: null },
    });
    await db.course.delete({ where: { id: course.id } });
    await db.user.delete({ where: { id: learner.id } });
    await db.$disconnect();
  }
});
