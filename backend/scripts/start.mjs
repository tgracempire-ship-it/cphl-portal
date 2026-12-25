import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextBin = require.resolve("next/dist/bin/next");

const port = String(process.env.PORT || "4000");
const host = String(process.env.HOST || "0.0.0.0");

const child = spawn(
  process.execPath,
  [nextBin, "start", "-H", host, "-p", port],
  { stdio: "inherit", env: process.env },
);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
