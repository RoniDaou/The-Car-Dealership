/** Run a Django management command through the project virtual environment. */
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backend = join(root, "backend");
const python = join(backend, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");

if (!existsSync(python)) {
  console.error("Python environment not found. Run `npm run setup` first.");
  process.exit(1);
}

const args = process.argv.slice(2);
if (!args.length) {
  console.error("Provide a Django command, for example: node scripts/django.mjs migrate");
  process.exit(1);
}

const result = spawnSync(python, ["manage.py", ...args], { cwd: backend, stdio: "inherit", shell: false });
process.exit(result.status ?? 1);
