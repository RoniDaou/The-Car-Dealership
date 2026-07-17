/** Start the optimized Next.js standalone server from a local production build. */
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const frontend = join(root, "frontend");
const standaloneFrontend = join(frontend, ".next", "standalone", "frontend");
const server = join(standaloneFrontend, "server.js");

if (!existsSync(server)) {
  console.error("Production frontend build not found. Run `npm run build` first.");
  process.exit(1);
}

// Next.js leaves static assets outside the standalone tree; copy them beside the server for local starts.
const staticDestination = join(standaloneFrontend, ".next", "static");
rmSync(staticDestination, { recursive: true, force: true });
mkdirSync(dirname(staticDestination), { recursive: true });
cpSync(join(frontend, ".next", "static"), staticDestination, { recursive: true });

const publicDestination = join(standaloneFrontend, "public");
rmSync(publicDestination, { recursive: true, force: true });
cpSync(join(frontend, "public"), publicDestination, { recursive: true });

const child = spawn(process.execPath, [server], {
  cwd: standaloneFrontend,
  stdio: "inherit",
  shell: false,
  env: {
    ...process.env,
    HOSTNAME: process.env.FRONTEND_HOST || "0.0.0.0",
    PORT: process.env.FRONTEND_PORT || "3000",
    NODE_ENV: "production",
  },
});

for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
child.on("error", (error) => {
  console.error(`Unable to start frontend: ${error.message}`);
  process.exit(1);
});
