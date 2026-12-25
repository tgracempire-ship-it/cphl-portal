import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function login(page: Page, email: string) {
  const result = await page.request.post("/api/auth/login", {
    data: { email, password: "CphlDemo!2026" },
  });
  expect(result.ok()).toBeTruthy();
}

async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
}

test("referral selection carries the selected stream into the guide", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Referral stream").selectOption("diagnostics");
  await expect(
    page.getByText(
      "Confirm specimen eligibility and the receiving laboratory before arranging transport.",
    ),
  ).toBeVisible();
  await page.getByRole("link", { name: "Open referral guidance" }).click();
  await expect(page).toHaveURL(/stream=diagnostics/);
  await expect(page.getByLabel("Referral stream")).toHaveValue("diagnostics");
  await page
    .getByRole("link", { name: "Review the dispatch checklist" })
    .click();
  await expect(page).toHaveURL(/#dispatch-checklist/);
});

test("campus photographs have independent frames and source credits", async ({
  page,
}) => {
  await page.goto("/heritage");
  const gallery = page.getByLabel("Institutional photographs");
  await expect(gallery.getByRole("img")).toHaveCount(2);
  await expect(
    gallery.getByRole("link", { name: "Original photograph: ASLM" }),
  ).toHaveAttribute("href", /aslm.org/);
  await expect(
    gallery.getByRole("link", { name: "Original photograph: IHVN" }),
  ).toHaveAttribute("href", /ihvnigeria.org/);
  await expect(page.getByRole("slider")).toHaveCount(0);
});

for (const width of [1440, 1280, 768, 375, 430]) {
  test(`public navigation and layouts at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "/",
      "/capabilities",
      "/heritage",
      "/publications",
      "/submit-sample",
      "/login",
    ]) {
      await page.goto(route);
      await expect(page.getByRole("heading").first()).toBeVisible();
      await noOverflow(page);
    }
    if (width < 1000) {
      await page.goto("/");
      const toggle = page.getByRole("button", { name: "Open navigation" });
      await toggle.click();
      await expect(
        page.getByRole("navigation", { name: "Mobile navigation" }),
      ).toBeVisible();
      await page
        .getByRole("navigation", { name: "Mobile navigation" })
        .getByRole("link", { name: "Capabilities" })
        .click();
      await expect(page).toHaveURL(/capabilities/);
      await expect(
        page.getByRole("navigation", { name: "Mobile navigation" }),
      ).toHaveCount(0);
    }
  });
}

test("public page has no serious or critical automated accessibility violations", async ({
  page,
}) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    ),
  ).toEqual([]);
});

test("login form signs in and shows the role-specific QMS training workspace", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Institutional Email").fill("qms.lead@cphl.demo");
  await page.getByLabel("Password", { exact: true }).fill("CphlDemo!2026");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Quality oversight",
  );
  await page.getByRole("button", { name: "Search portal" }).click();
  const dialog = page.getByRole("dialog", { name: "Search the portal" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Search portal" }),
  ).toBeFocused();
});

test("Training Studio course dialog contains keyboard focus and closes with Escape", async ({
  page,
}) => {
  await login(page, "qms.lead@cphl.demo");
  await page.goto("/studio");
  await page.getByRole("button", { name: "New Course" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Course Title").fill("Keyboard accessibility check");
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => !!document.activeElement?.closest("dialog")),
    ).toBeTruthy();
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "New Course" }),
  ).toBeFocused();
});

test("collapsed sidebar fits its controls and search distinguishes loading from empty results", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, "qms.lead@cphl.demo");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  const sidebar = page.getByRole("complementary", {
    name: "Workspace sidebar",
  });
  const bounds = await sidebar.boundingBox();
  for (const name of ["Expand sidebar", "Sign out"]) {
    const control = await sidebar.getByRole("button", { name }).boundingBox();
    expect(control!.x).toBeGreaterThanOrEqual(bounds!.x);
    expect(control!.x + control!.width).toBeLessThanOrEqual(
      bounds!.x + bounds!.width,
    );
  }
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/search?**", async (route) => {
    await pending;
    await route.fulfill({ json: { results: [] } });
  });
  await page.getByRole("button", { name: "Search portal" }).click();
  await page
    .getByLabel("Search courses, programs and certificates")
    .fill("unmatched");
  await expect(page.getByRole("status")).toHaveText(
    "Searching permitted records…",
  );
  await expect(page.getByText(/No permitted matches found/)).toHaveCount(0);
  release();
  await expect(page.getByText(/No permitted matches found/)).toBeVisible();
});

test("portal pages recover to login after the browser session is cleared", async ({
  page,
  context,
}) => {
  await login(page, "qms.lead@cphl.demo");
  await page.goto("/dashboard");
  await context.clearCookies();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const route of ["/dashboard", "/training", "/studio", "/gradebook"]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByLabel("Institutional Email")).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("staff training deep link opens certificates and protected studio/gradebook/admin redirect", async ({
  page,
}) => {
  await login(page, "staff@cphl.demo");
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Your workspace",
  );
  await page.goto("/training?tab=certificates");
  await expect(
    page.getByRole("columnheader", { name: "Certificate", exact: true }),
  ).toBeVisible();
  for (const restricted of ["/studio", "/gradebook", "/admin"]) {
    await page.goto(restricted);
    await expect(page).toHaveURL(/dashboard/);
  }
});

test("auditor retains read-only UI and server restrictions", async ({
  page,
}) => {
  await login(page, "auditor@cphl.demo");
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Compliance overview",
  );
  await page.goto("/gradebook?tab=expiry");
  await expect(
    page.getByRole("button", { name: "Notify" }),
  ).toHaveCount(0);
  for (const [url, method] of [
    ["/api/training/courses", "POST"],
    ["/api/uploads/authorize", "POST"],
    ["/api/calendar", "POST"],
    ["/api/notifications", "PATCH"],
    ["/api/admin/users", "PATCH"],
  ]) {
    const response = await page.request.fetch(url, { method, data: {} });
    expect(response.status()).toBe(403);
  }
});

test("major staff modules remain responsive and readable", async ({ page }) => {
  await login(page, "admin@cphl.demo");
  for (const width of [1440, 768, 375, 430]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "/dashboard",
      "/training",
      "/studio",
      "/gradebook",
      "/calendar",
      "/notifications",
      "/audit",
      "/admin",
    ]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await noOverflow(page);
    }
  }
});

test("Safety workspace highlights expiring biosafety certificates", async ({
  page,
}) => {
  await login(page, "safety.lead@cphl.demo");
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Safety oversight",
  );
  await expect(
    page.getByRole("heading", { name: "Expiring & expired certificates" }),
  ).toBeVisible();
});

test("mobile workspace navigation contains focus and returns it to the menu button", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await login(page, "qms.lead@cphl.demo");
  await page.goto("/dashboard");
  const trigger = page.getByRole("button", { name: "Open menu" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Workspace navigation" });
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => !!document.activeElement?.closest("dialog")),
    ).toBeTruthy();
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("dark mode persists and reduced-motion preference is respected", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  expect(
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
  ).toBeTruthy();
});
