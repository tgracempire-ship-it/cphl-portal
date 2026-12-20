import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const base = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ reducedMotion: "reduce" });
const page = await context.newPage();
page.setDefaultTimeout(120000);
const report = [];
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
async function settle() {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const image of document.images) {
      image.loading = "eager";
    }
    await Promise.all(
      Array.from(document.images, (image) => image.decode().catch(() => {})),
    );
  });
  await page.waitForTimeout(400);
}
async function capture(route, name, widths = [1440, 390]) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 });
    const response = await page.goto(base + route, { waitUntil: "load" });
    await settle();
    await page.screenshot({
      path: `.impeccable/review/${name}-${width}.png`,
      fullPage: true,
      animations: "disabled",
      caret: "initial",
    });
    if (name === "home" && (width === 1440 || width === 375)) {
      await page.screenshot({ path: `.impeccable/review/home-first-${width}.png`, fullPage: false, animations: "disabled", caret: "initial" });
    }
    report.push({
      route,
      width,
      status: response.status(),
      overflow: await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      brokenImages: await page
        .locator("img")
        .evaluateAll((images) =>
          images
            .filter((i) => !i.complete || !i.naturalWidth)
            .map((i) => i.src),
        ),
    });
  }
}
await fs.mkdir(".impeccable/review", { recursive: true });
await capture("/", "home", [1440, 1280, 768, 375, 430]);
for (const [route, name] of [
  ["/capabilities", "capabilities"],
  ["/heritage", "heritage"],
  ["/publications", "publications"],
  ["/submit-sample?stream=diagnostics", "referral"],
  ["/login", "login"],
])
  await capture(route, name);
const login = await page.request.post(base + "/api/auth/login", {
  data: { email: "qms.lead@cphl.demo", password: "CphlDemo!2026" },
});
report.push({ login: login.status() });
for (const [route, name] of [
  ["/dashboard", "qms-dashboard"],
  ["/documents", "documents"],
  ["/projects", "projects"],
  ["/training", "training"],
  ["/safety", "safety"],
  ["/calendar", "calendar"],
  ["/notifications", "notifications"],
  ["/audit", "audit"],
])
  await capture(route, name);
for (const [index, prefix, name] of [
  ["/documents", "/documents/", "document-detail"],
  ["/projects", "/projects/", "project-detail"],
  ["/training", "/training/", "course"],
]) {
  await page.goto(base + index);
  const href = await page
    .locator(`main a[href^="${prefix}"]`)
    .first()
    .getAttribute("href");
  if (href) await capture(href, name);
}
await page.goto(base + "/documents");
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: 1000 });
  await page.getByRole("button", { name: "Upload Document" }).click();
  await page.screenshot({
    path: `.impeccable/review/document-dialog-${width}.png`,
    fullPage: true,
    animations: "disabled",
    caret: "initial",
  });
  await page.keyboard.press("Escape");
}
await page.setViewportSize({ width: 390, height: 1000 });
await page.goto(base + "/dashboard");
await page.getByRole("button", { name: "Open menu" }).click();
await page.screenshot({ path: ".impeccable/review/mobile-menu-390.png", fullPage: true, animations: "disabled", caret: "initial" });
await page.keyboard.press("Escape");
await page.goto(base + "/");
await page.getByRole("button", { name: "Use dark theme" }).click();
await capture("/", "home-dark");
await capture("/dashboard", "dashboard-dark");
await page.goto(base + "/");
await page.getByRole("button", { name: "Use light theme" }).click();
await page.request.post(base + "/api/auth/logout");
for (const [email, name] of [
  ["safety.lead@cphl.demo", "safety-dashboard"],
  ["staff@cphl.demo", "staff-dashboard"],
  ["auditor@cphl.demo", "auditor-dashboard"],
  ["admin@cphl.demo", "admin-dashboard"],
]) {
  await page.request.post(base + "/api/auth/login", {
    data: { email, password: "CphlDemo!2026" },
  });
  await capture("/dashboard", name);
  if (email === "admin@cphl.demo") await capture("/admin", "admin");
  await page.request.post(base + "/api/auth/logout");
}
await fs.writeFile(
  ".impeccable/review/browser-report.json",
  JSON.stringify({ report, errors }, null, 2),
);
console.log(
  JSON.stringify(
    {
      captures: report.length,
      failures: report.filter(
        (r) => r.overflow || r.status >= 400 || r.brokenImages?.length,
      ),
      errors,
    },
    null,
    2,
  ),
);
await browser.close();
