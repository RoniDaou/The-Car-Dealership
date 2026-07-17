/** Remove generated dependencies, build output, caches, and optional local state. */

import { existsSync, readdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const removeLocalState = process.argv.includes("--all");

const generatedPaths = [
  "node_modules",
  ".next",
  "frontend/node_modules",
  "frontend/.next",
  "frontend/out",
  "frontend/tsconfig.tsbuildinfo",
  "backend/.venv",
  "backend/staticfiles",
  ".ruff_cache",
  ".pytest_cache",
];

if (removeLocalState) {
  generatedPaths.push("backend/.env", "frontend/.env.local", ".env");
}

function removePythonCaches(directory) {
  if (!existsSync(directory)) return;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__pycache__") rmSync(path, { recursive: true, force: true });
      else removePythonCaches(path);
    } else if (entry.name.endsWith(".pyc")) {
      rmSync(path, { force: true });
    }
  }
}

for (const relativePath of generatedPaths) {
  const path = join(root, relativePath);
  if (existsSync(path)) {
    rmSync(path, { recursive: true, force: true });
    console.log(`Removed ${relativePath}`);
  }
}
removePythonCaches(join(root, "backend"));

console.log(removeLocalState ? "Full local reset complete." : "Generated files removed; local data and environment files were preserved.");
