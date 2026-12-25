import { test, expect } from "@playwright/test";

test("separate backend enforces access and frontend forwards the session", async ({
  request,
}) => {
  const backend = process.env.PLAYWRIGHT_BACKEND_URL || "http://localhost:4000";
  expect((await request.get(`${backend}/api/health`)).status()).toBe(200);
  expect((await request.get(`${backend}/api/views/admin`)).status()).toBe(401);
  const login = await request.post("/api/auth/login", {
    data: { email: "auditor@cphl.demo", password: "CphlDemo!2026" },
  });
  expect(login.ok()).toBeTruthy();
  const dashboard = await request.get("/api/views/dashboard");
  expect(dashboard.ok()).toBeTruthy();
  expect(await dashboard.text()).not.toContain("passwordHash");
  expect(
    (
      await request.post("/api/training/courses", {
        data: { code: "BLOCKED", title: "Blocked", description: "Blocked", unit: "QMS" },
      })
    ).status(),
  ).toBe(403);
  await request.post("/api/auth/logout");
  expect((await request.get("/api/views/dashboard")).status()).toBe(401);
});
