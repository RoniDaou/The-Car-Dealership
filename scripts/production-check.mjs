/** Run Django's deployment checks with hardened representative settings. */
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backend = join(root, "backend");
const python = join(backend, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");

if (!existsSync(python)) {
  console.error("Run `npm run setup` before running deployment checks.");
  process.exit(1);
}

const env = {
  ...process.env,
  DJANGO_DEBUG: "false",
  DJANGO_SECRET_KEY: process.env.DJANGO_SECRET_KEY || "deployment-check-only-secret-key-with-more-than-fifty-characters-123456",
  DJANGO_ALLOWED_HOSTS: process.env.DJANGO_ALLOWED_HOSTS || "example.com",
  FRONTEND_URL: "https://example.com",
  CORS_ALLOWED_ORIGINS: "https://example.com",
  CSRF_TRUSTED_ORIGINS: "https://example.com",
  REDIS_URL: process.env.REDIS_URL || "redis://localhost:6379/15",
  DATABASE_URL: process.env.DATABASE_URL || "postgresql://check:check@database:5432/check",
  DB_SSL_REQUIRED: "true",
  COOKIE_SECURE: "true",
  SECURE_SSL_REDIRECT: "true",
  SECURE_HSTS_SECONDS: "31536000",
  EMAIL_BACKEND: "django.core.mail.backends.smtp.EmailBackend",
  EMAIL_HOST: "mail.example.com",
  DEFAULT_FROM_EMAIL: "Daou Motors <no-reply@example.com>",
};

const result = spawnSync(python, ["manage.py", "check", "--deploy"], {
  cwd: backend,
  env,
  stdio: "inherit",
  shell: false,
});
process.exit(result.status ?? 1);
