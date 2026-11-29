#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const server = path.join(root, "server");
const client = path.join(root, "client");
const output = path.resolve(process.argv[2] ?? "");
if (!process.argv[2]) {
  console.error("Usage: node scripts/build-phantasy-runtime.mjs <Phantasy prod-resources/agent-connect directory>");
  process.exit(2);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const pyInstaller = process.env.PYINSTALLER ?? "pyinstaller";
const npm = process.env.NPM ?? (process.platform === "win32" ? "npm.cmd" : "npm");
const buildRoot = path.join(root, ".build", "phantasy-runtime");
rmSync(buildRoot, { recursive: true, force: true });
mkdirSync(buildRoot, { recursive: true });
rmSync(path.join(output, "api"), { recursive: true, force: true });
rmSync(path.join(output, "console"), { recursive: true, force: true });
mkdirSync(path.join(output, "api"), { recursive: true });
mkdirSync(path.join(output, "console"), { recursive: true });

run(pyInstaller, [
  "--noconfirm",
  "--clean",
  "--onefile",
  "--name",
  "phantasy-agent-connect",
  "--distpath",
  path.join(buildRoot, "api"),
  "--workpath",
  path.join(buildRoot, "work"),
  "--specpath",
  path.join(buildRoot, "spec"),
  ...[
    "uvicorn",
    "fastapi",
    "starlette",
    "sqlalchemy",
    "aiosqlite",
    "greenlet",
    "pydantic",
    "pydantic_settings",
    "httpx",
    "cryptography",
    "multipart",
    "jsonschema",
    "alembic",
  ].flatMap((module) => ["--collect-all", module]),
  ...["mcp.server", "mcp.shared"].flatMap((module) => ["--collect-submodules", module]),
  "main.py",
], { cwd: server });

run(npm, ["install", "--no-audit", "--no-fund"], {
  cwd: client,
  shell: process.platform === "win32",
});
run(npm, ["run", "build"], {
  cwd: client,
  env: { ...process.env, NEXT_PUBLIC_API_URL: "http://127.0.0.1:8000" },
});

const standalone = path.join(client, ".next", "standalone");
if (!existsSync(path.join(standalone, "server.js"))) {
  throw new Error("Next.js standalone server was not produced. Keep output: standalone in next.config.ts.");
}
cpSync(standalone, path.join(output, "console"), { recursive: true });
const staticFiles = path.join(client, ".next", "static");
if (existsSync(staticFiles)) cpSync(staticFiles, path.join(output, "console", ".next", "static"), { recursive: true });
const publicFiles = path.join(client, "public");
if (existsSync(publicFiles)) cpSync(publicFiles, path.join(output, "console", "public"), { recursive: true });

const binaryName = process.platform === "win32" ? "phantasy-agent-connect.exe" : "phantasy-agent-connect";
const builtBinary = path.join(buildRoot, "api", binaryName);
if (!existsSync(builtBinary)) throw new Error(`PyInstaller did not produce ${binaryName}.`);
cpSync(builtBinary, path.join(output, "api", binaryName));
if (process.platform !== "win32") chmodSync(path.join(output, "api", binaryName), 0o755);
cpSync(path.join(root, "LICENSE"), path.join(output, "LICENSE.agent-connect"));
cpSync(path.join(root, "UPSTREAM.md"), path.join(output, "UPSTREAM.md"));
console.log(`Phantasy Agent Connect runtime written to ${output}`);
