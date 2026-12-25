import { execFileSync } from "node:child_process";
import path from "node:path";

const prismaBin = path.resolve(
  process.cwd(),
  "..",
  "node_modules",
  ".bin",
  process.platform === "win32" ? "prisma.cmd" : "prisma",
);

// `prisma generate` only emits TypeScript client code and never connects to PostgreSQL,
// but Prisma validates that env("DATABASE_URL") and env("DIRECT_URL") are defined.
// Providing generation-only fallbacks allows frontend workspace installs (which carry
// ONLY BACKEND_URL and zero database secrets) to complete `npm ci` cleanly.
const env = {
  ...process.env,
  DATABASE_URL:
    process.env.DATABASE_URL ||
    "postgresql://build_only:build_only@127.0.0.1:5432/cphl_codegen",
  DIRECT_URL:
    process.env.DIRECT_URL ||
    "postgresql://build_only:build_only@127.0.0.1:5432/cphl_codegen",
};

if (process.platform === "win32") {
  execFileSync("cmd.exe", ["/c", prismaBin, "generate"], {
    stdio: "inherit",
    env,
  });
} else {
  execFileSync(prismaBin, ["generate"], {
    stdio: "inherit",
    env,
  });
}
