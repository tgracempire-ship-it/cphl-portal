import { test, expect } from "@playwright/test";

// Run only against a local/demo database: these tests create labelled demonstration records.
test("controlled document upload, immutable version, attached review and approval", async ({
  page,
}) => {
  await page.request.post("/api/auth/login", {
    data: { email: "qms.lead@cphl.demo", password: "CphlDemo!2026" },
  });
  const title = `E2E demonstration review ${Date.now()}`;
  await page.goto("/documents");
  await page.getByRole("button", { name: "Upload Document" }).click();
  await page.getByLabel("Document Title").fill(title);
  await page
    .locator("#doc-file")
    .setInputFiles({
      name: "demonstration.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(
        "Demonstration procedure, version one. No clinical data.",
      ),
    });
  await page.getByRole("button", { name: "Submit Document" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(
    page.getByText("Version 1", { exact: false }).first(),
  ).toBeVisible();
  await page
    .getByPlaceholder("Change summary (e.g., Addressed Lead feedback)")
    .fill("Demonstration version increment");
  await page
    .locator("input[type=file]")
    .last()
    .setInputFiles({
      name: "demonstration-v2.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(
        "Demonstration procedure, version two. No clinical data.",
      ),
    });
  await page.getByRole("button", { name: "Upload Version 2" }).click();
  await expect(
    page.getByText("demonstration-v2.txt", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByText("demonstration.txt", { exact: false }),
  ).toBeVisible();
  await page
    .getByLabel("Add Review Comment")
    .fill("E2E demonstration review with evidence.");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "review-evidence.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Demonstration review evidence."),
    });
  await page.getByRole("button", { name: "Post Comment" }).click();
  await expect(
    page.getByText("E2E demonstration review with evidence.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /review-evidence.txt/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Approve Document" }).click();
  await expect(
    page.getByText("Document status updated to Approved."),
  ).toBeVisible();
});

test("project creation validates workspace URLs and preserves task/review/closure flows", async ({
  page,
}) => {
  await page.request.post("/api/auth/login", {
    data: { email: "qms.lead@cphl.demo", password: "CphlDemo!2026" },
  });
  const title = `E2E demonstration project ${Date.now()}`;
  await page.goto("/projects");
  await page.getByRole("button", { name: "New Project" }).click();
  await page.getByLabel("Project Title").fill(title);
  await page
    .getByLabel("Description & Deliverables")
    .fill("Demonstration frontend regression project, no operational data.");
  const workspace = page.getByLabel(
    "External Google Doc / Sheet URL (optional)",
  );
  await workspace.fill("https://example.com/unapproved-workspace");
  await page
    .getByRole("button", { name: "Create Project", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page
      .getByText(/Google Docs|Google Drive|Google Workspace|docs.google.com/)
      .last(),
  ).toBeVisible();
  await workspace.fill("https://docs.google.com/document/d/demo-reference");
  await page
    .getByRole("button", { name: "Create Project", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  const projectId = page.url().split("/").pop()!;
  await expect(
    page.getByRole("link", { name: "Open Google Workspace" }),
  ).toHaveAttribute(
    "href",
    "https://docs.google.com/document/d/demo-reference",
  );
  await page
    .getByPlaceholder("Add a new deliverable task…")
    .fill("Demonstration deliverable");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("button", { name: /Demonstration deliverable/ }).click();
  await expect(page.getByText("100%", { exact: true })).toBeVisible();
  await page
    .getByLabel("Feedback / Notes (@mentions supported)")
    .fill("Demonstration progress update.");
  await page.getByRole("button", { name: "Submit Review Update" }).click();
  await expect(
    page.getByText("Demonstration progress update.", { exact: true }),
  ).toBeVisible();
  await page.request.post("/api/auth/logout");
  await page.request.post("/api/auth/login", {
    data: { email: "staff@cphl.demo", password: "CphlDemo!2026" },
  });
  const rejected = await page.request.post(
    `/api/projects/${projectId}/reviews`,
    { data: { decision: "CLOSED", feedback: "Must not be permitted" } },
  );
  expect(rejected.status()).toBe(403);
  await page.request.post("/api/auth/logout");
  await page.request.post("/api/auth/login", {
    data: { email: "qms.lead@cphl.demo", password: "CphlDemo!2026" },
  });
  // A previous router.refresh can finish during the API-only role switch.
  // Navigate explicitly to the project under the newly established session.
  await page.goto(`/projects/${projectId}`);
  await page.getByLabel("Action / Status Update").selectOption("CLOSED");
  await page
    .getByLabel("Feedback / Notes (@mentions supported)")
    .fill("Demonstration closure after review.");
  await page.getByRole("button", { name: "Submit Review Update" }).click();
  await expect(
    page.getByText(/This project has been explicitly closed/),
  ).toBeVisible();
});
