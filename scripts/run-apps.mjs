import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const next = require.resolve("next/dist/bin/next");
const mode = process.argv[2] || "dev";
if (!["dev", "start"].includes(mode)) throw new Error("Use dev or start");
const children = [];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}
for (const [directory, port] of [
  ["backend", 4000],
  ["frontend", 3001],
]) {
  const child = spawn(process.execPath, [next, mode, "-p", String(port)], {
    cwd: path.resolve(directory),
    stdio: "inherit",
    env: {
      ...process.env,
      ...(directory === "frontend"
        ? { BACKEND_URL: process.env.BACKEND_URL || "http://127.0.0.1:4000" }
        : {}),
    },
  });
  children.push(child);
  child.on("exit", (code) => {
    if (!stopping) stop(code || 0);
  });
  child.on("error", (error) => {
    console.error(error);
    stop(1);
  });
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
