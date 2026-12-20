import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const base = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3001";
  const reports = [];
  await page.request.post(base + "/api/auth/login", {
    data: { email: "admin@cphl.demo", password: "CphlDemo!2026" },
  });
  for (const route of [
    "/capabilities",
    "/heritage",
    "/publications",
    "/submit-sample",
    "/login",
    "/dashboard",
    "/documents",
    "/projects",
    "/training",
    "/safety",
    "/calendar",
    "/notifications",
    "/audit",
    "/admin",
  ]) {
    await page.goto(base + route);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    reports.push({
      route,
      violations: result.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          html: n.html,
          summary: n.failureSummary,
        })),
      })),
    });
  }
  await fs.writeFile(
    ".impeccable/review/accessibility-report.json",
    JSON.stringify(reports, null, 2),
  );
  console.log(
    JSON.stringify(
      reports.map((r) => ({
        route: r.route,
        issues: r.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          count: v.nodes.length,
        })),
      })),
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
