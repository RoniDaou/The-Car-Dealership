// This launcher starts Django with the project virtual environment, allowing the root npm command to run the complete application consistently.
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backend = join(root, "backend");
const python = join(
  backend,
  ".venv",
  process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
);

if (!existsSync(python)) {
  console.error("Python environment not found. Run `npm run setup` once before starting the application.");
  process.exit(1);
}

const child = spawn(python, ["manage.py", "runserver", "127.0.0.1:8000"], {
  cwd: backend,
  stdio: "inherit",
  shell: false,
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("exit", (code) => process.exit(code ?? 0));
child.on("error", (error) => {
  console.error(`Unable to start Django: ${error.message}`);
  process.exit(1);
});
