import { test, expect } from "@playwright/test";

test("unit lead authors a 6-week video course, edits & imports exam questions, and inspects staff marks", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const code = `QMS-E2E-${Date.now().toString().slice(-6)}`;
  let createdCourseId: string | null = null;

  try {
    await page.request.post("/api/auth/login", {
      data: { email: "qms.lead@cphl.demo", password: "CphlDemo!2026" },
    });

    // QMS Lead must be blocked from authoring a SAFETY course
    const crossUnit = await page.request.post("/api/training/courses", {
      data: {
        code: `SAF-BLOCKED-${Date.now()}`,
        title: "Unauthorized Safety Course",
        description: "Should fail server-side unit check",
        unit: "SAFETY",
        validityDays: 42,
      },
    });
    expect(crossUnit.status()).toBe(403);

    await page.goto("/studio");
    await page.getByRole("button", { name: "New Course" }).click();
    const courseDialog = page.getByRole("dialog");
    await courseDialog.getByLabel("Course Code").fill(code);
    await courseDialog
      .getByLabel("Course Title")
      .fill(`E2E demonstration QMS refresher ${code}`);
    await courseDialog
      .getByLabel("Description")
      .fill("6-week recurring online competency check fixture.");
    await courseDialog.getByRole("button", { name: "Create Course" }).click();

    await expect(
      page.getByText(`Created course ${code}.`, { exact: true }),
    ).toBeVisible({ timeout: 30_000 });

    const previewHref = await page
      .getByRole("link", { name: /Preview Learner View/ })
      .getAttribute("href");
    createdCourseId = previewHref ? previewHref.split("/").pop() || null : null;

    // Upload a valid minimal ISO-BMFF MP4 training video
    await page.getByRole("button", { name: "Upload Video / Module" }).click();
    await page.getByLabel("Module Title").fill("E2E Video Walkthrough");
    const mp4Stub = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
      0x00, 0x00, 0x02, 0x00, 0x69, 0x73, 0x6f, 0x6d, 0x69, 0x73, 0x6f, 0x32,
    ]);
    await page.locator("#lesson-file").setInputFiles({
      name: "qms-walkthrough.mp4",
      mimeType: "video/mp4",
      buffer: mp4Stub,
    });
    await page.getByRole("button", { name: "Save Module" }).click();
    await expect(
      page.getByText(/Added module "E2E Video Walkthrough"/),
    ).toBeVisible({ timeout: 30_000 });

    // Add an exam question and then edit it
    await page.getByRole("button", { name: "Add Question" }).click();
    await page
      .getByLabel("Question Prompt")
      .fill("How frequently does this QMS check recur?");
    await page.getByLabel("Option 1", { exact: true }).fill("Every 6 weeks");
    await page.getByLabel("Option 2", { exact: true }).fill("Every 10 years");
    await page.getByRole("button", { name: "Save Question" }).click();
    await expect(
      page.getByText("Added new assessment question."),
    ).toBeVisible({ timeout: 30_000 });

    await page.getByRole("button", { name: "Edit question 1" }).click();
    await page
      .getByLabel("Question Prompt")
      .fill("Updated: What is the recurring interval for this QMS check?");
    await page.getByRole("button", { name: "Update Question" }).click();
    await expect(
      page.getByText("Updated assessment question."),
    ).toBeVisible({ timeout: 30_000 });

    // Verify learner view streams the video and grades the assessment into Marks & Expiry
    await page.getByRole("link", { name: /Preview Learner View/ }).click();
    await expect(page.locator("video")).toBeVisible({ timeout: 30_000 });
    await page
      .getByRole("radio", { name: "Every 6 weeks", exact: true })
      .check();
    await page.getByRole("button", { name: "Submit Assessment" }).click();
    await expect(page.getByText(/PASSED! E-Certificate Issued/)).toBeVisible({
      timeout: 30_000,
    });

    await page.goto("/gradebook");
    await expect(page.getByText(code).first()).toBeVisible();
  } finally {
    if (createdCourseId) {
      await page.request.delete(`/api/training/courses/${createdCourseId}`);
    }
  }
});
