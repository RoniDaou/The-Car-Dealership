/** Cross-platform first-run setup for local development. */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backend = join(root, "backend");
const frontend = join(root, "frontend");
const isWindows = process.platform === "win32";
const npmCli = process.env.npm_execpath;
const venvPython = join(
  backend,
  ".venv",
  isWindows ? "Scripts/python.exe" : "bin/python",
);
const supportedPython = { min: [3, 11], max: [3, 14] };

function run(command, args, cwd = root) {
  console.log(`\n› ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: false,
  });
  if (result.error || result.status !== 0) {
    const reason = result.error?.message ?? `exit code ${result.status}`;
    throw new Error(`Command failed (${reason}): ${command} ${args.join(" ")}`);
  }
}

function readVersion(command, args = []) {
  const result = spawnSync(command, [...args, "--version"], {
    encoding: "utf8",
    shell: false,
  });
  if (result.status !== 0) return null;
  const match = `${result.stdout}${result.stderr}`.match(
    /Python\s+(\d+)\.(\d+)/i,
  );
  return match ? [Number(match[1]), Number(match[2])] : null;
}

function isSupported([major, minor]) {
  const [minMajor, minMinor] = supportedPython.min;
  const [maxMajor, maxMinor] = supportedPython.max;
  return (
    (major > minMajor || (major === minMajor && minor >= minMinor)) &&
    (major < maxMajor || (major === maxMajor && minor <= maxMinor))
  );
}

function findSystemPython() {
  const candidates = isWindows
    ? [
        { command: "py", args: ["-3.14"] },
        { command: "py", args: ["-3.13"] },
        { command: "py", args: ["-3.12"] },
        { command: "py", args: ["-3.11"] },
        { command: "python", args: [] },
      ]
    : [
        { command: "python3.14", args: [] },
        { command: "python3.13", args: [] },
        { command: "python3.12", args: [] },
        { command: "python3.11", args: [] },
        { command: "python3", args: [] },
        { command: "python", args: [] },
      ];

  for (const candidate of candidates) {
    const version = readVersion(candidate.command, candidate.args);
    if (version && isSupported(version)) return { ...candidate, version };
  }
  throw new Error(
    "Python 3.11 through 3.14 was not found. Install a supported Python version and run setup again.",
  );
}

function ensureLocalEnvironmentFiles() {
  const backendEnv = join(backend, ".env");
  if (!existsSync(backendEnv)) {
    copyFileSync(join(backend, ".env.example"), backendEnv);
    console.log("\n✓ Created backend/.env.");
    console.log(
      "  Set its PostgreSQL credentials before continuing if they differ from the example.",
    );
  }

  const currentBackendEnv = readFileSync(backendEnv, "utf8");
  if (currentBackendEnv.includes("local-secret-generated-by-setup")) {
    const secret = randomBytes(48).toString("base64url");
    writeFileSync(
      backendEnv,
      currentBackendEnv.replace("local-secret-generated-by-setup", secret),
    );
    console.log("✓ Added a unique local Django secret to backend/.env.");
  }

  const frontendEnv = join(frontend, ".env.local");
  if (!existsSync(frontendEnv)) {
    copyFileSync(join(frontend, ".env.example"), frontendEnv);
    console.log("✓ Created frontend/.env.local.");
  }
}

function assertPostgresConfigured() {
  if (process.env.DATABASE_URL || process.env.POSTGRES_PASSWORD) return;

  const backendEnv = readFileSync(join(backend, ".env"), "utf8");
  if (backendEnv.includes("replace-with-your-local-postgres-password")) {
    throw new Error(
      "PostgreSQL is required. Edit backend/.env and replace POSTGRES_PASSWORD with the password for your local PostgreSQL role, then run setup again.",
    );
  }
}

try {
  console.log("\nDaou Motors · local development setup");
  console.log(
    "Installing JavaScript first so root commands remain available even if Python setup needs attention.",
  );

  if (!npmCli) {
    throw new Error(
      "npm executable path was not found. Start setup using: npm run setup",
    );
  }

  run(process.execPath, [
    npmCli,
    existsSync(join(root, "package-lock.json")) ? "ci" : "install",
    "--no-fund",
    "--no-audit",
  ]);
  ensureLocalEnvironmentFiles();
  assertPostgresConfigured();

  const systemPython = findSystemPython();
  console.log(`\n✓ Using Python ${systemPython.version.join(".")}.`);

  if (!existsSync(venvPython)) {
    run(systemPython.command, [
      ...systemPython.args,
      "-m",
      "venv",
      join(backend, ".venv"),
    ]);
  } else {
    console.log("✓ Existing Python virtual environment found.");
  }

  run(venvPython, [
    "-m",
    "pip",
    "install",
    "--upgrade",
    "pip",
    "setuptools",
    "wheel",
  ]);
  run(
    venvPython,
    ["-m", "pip", "install", "-r", "requirements-dev.txt"],
    backend,
  );
  run(venvPython, ["manage.py", "migrate"], backend);
  run(venvPython, ["manage.py", "check"], backend);
  run(process.execPath, [
    join(root, "node_modules", "typescript", "bin", "tsc"),
    "--noEmit",
    "-p",
    join(frontend, "tsconfig.json"),
  ]);

  console.log("\n✓ Setup complete.");
  console.log("  Start development: npm run dev");
  console.log("  Create an admin:  npm run admin:create");
  console.log("  Run all checks:   npm test\n");
} catch (error) {
  console.error(`\nSetup stopped: ${error.message}\n`);
  process.exit(1);
}
