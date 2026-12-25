import { defineConfig } from "@playwright/test";

const backendPort = process.env.PLAYWRIGHT_BACKEND_PORT || "4010";
const frontendPort = process.env.PLAYWRIGHT_FRONTEND_PORT || "3011";
const backendOrigin =
  process.env.PLAYWRIGHT_BACKEND_URL || `http://127.0.0.1:${backendPort}`;
process.env.PLAYWRIGHT_BACKEND_URL = backendOrigin;
process.env.NO_PROXY = "127.0.0.1,localhost";
process.env.no_proxy = "127.0.0.1,localhost";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL:
      process.env.PLAYWRIGHT_BASE_URL || `http://localhost:${frontendPort}`,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    reducedMotion: "reduce",
  },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : [
        {
          command: "npm run start --workspace @cphl/backend",
          url: `${backendOrigin}/api/health`,
          reuseExistingServer: false,
          timeout: 120_000,
          env: {
            ...process.env,
            PORT: backendPort,
          },
        },
        {
          command: `npm run start -- -p ${frontendPort}`,
          cwd: "./frontend",
          url: `http://localhost:${frontendPort}`,
          reuseExistingServer: false,
          timeout: 120_000,
          env: {
            ...process.env,
            BACKEND_URL: backendOrigin,
          },
        },
      ],
});
