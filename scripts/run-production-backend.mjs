/** Start the backend with a production WSGI server on Linux/macOS or Windows. */
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backend = join(root, "backend");
const python = join(backend, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
const port = process.env.BACKEND_PORT || "8000";

if (!existsSync(python)) {
  console.error("Python environment not found. Run `npm run setup` first.");
  process.exit(1);
}

const args = process.platform === "win32"
  ? ["-m", "waitress", "--listen", `0.0.0.0:${port}`, "config.wsgi:application"]
  : ["-m", "gunicorn", "config.wsgi:application", "--bind", `0.0.0.0:${port}`, "--workers", process.env.WEB_CONCURRENCY || "3", "--timeout", "60", "--access-logfile", "-"];

const child = spawn(python, args, { cwd: backend, stdio: "inherit", shell: false, env: { ...process.env, DJANGO_DEBUG: process.env.DJANGO_DEBUG || "false" } });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
child.on("error", (error) => { console.error(`Unable to start backend: ${error.message}`); process.exit(1); });
