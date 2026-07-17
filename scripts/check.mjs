/** Fast static checks used locally and in CI. */
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backend = join(root, "backend");
const isWindows = process.platform === "win32";
const python = join(backend, ".venv", isWindows ? "Scripts/python.exe" : "bin/python");

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit", shell: false });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!existsSync(python)) {
  console.error("Run `npm run setup` before running checks.");
  process.exit(1);
}

run(python, ["-m", "ruff", "check", "config", "dealership", "manage.py"], backend);
run(python, ["manage.py", "check"], backend);
run(python, ["manage.py", "makemigrations", "--check", "--dry-run"], backend);
run(process.execPath, [join(root, "node_modules", "eslint", "bin", "eslint.js"), ".", "--max-warnings=0"], join(root, "frontend"));
run(process.execPath, [join(root, "node_modules", "typescript", "bin", "tsc"), "--noEmit", "-p", join(root, "frontend", "tsconfig.json")]);
