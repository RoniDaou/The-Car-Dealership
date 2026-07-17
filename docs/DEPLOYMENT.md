# Deployment checklist

Use this checklist for a real public deployment. Docker Compose is intended for local production-like testing, not as a complete hosting platform.

## Required services

- Linux container platform or virtual machines
- Managed PostgreSQL on a supported current minor release
- Managed Redis or a compatible managed cache
- SMTP or transactional email provider
- HTTPS domain and reverse proxy or load balancer
- Centralized logs, error monitoring, uptime checks, and backups

## Backend environment

```dotenv
DJANGO_SECRET_KEY=<unique-secret-of-at-least-50-characters>
DJANGO_DEBUG=false
DJANGO_ALLOWED_HOSTS=www.example.com,api.example.com
DJANGO_ADMIN_URL=<private-unpredictable-path>/
DATABASE_URL=postgresql://...
DB_SSL_REQUIRED=true
REDIS_URL=rediss://...
CORS_ALLOWED_ORIGINS=https://www.example.com
CSRF_TRUSTED_ORIGINS=https://www.example.com
COOKIE_SECURE=true
SECURE_SSL_REDIRECT=true
SECURE_HSTS_SECONDS=31536000
API_NUM_PROXIES=<exact-trusted-proxy-count>
FRONTEND_URL=https://www.example.com
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_HOST_USER=<secret>
EMAIL_HOST_PASSWORD=<secret>
EMAIL_USE_TLS=true
DEFAULT_FROM_EMAIL=Daou Motors <no-reply@example.com>
```

## Frontend environment

```dotenv
NEXT_PUBLIC_API_URL=/api
API_INTERNAL_URL=http://backend:8000/api
BACKEND_INTERNAL_URL=http://backend:8000
SITE_URL=https://www.example.com
ADMIN_URL=https://api.example.com/<private-admin-path>/
CONTACT_EMAIL=contact@example.com
CONTACT_PHONE=+961...
```

## Build images

```bash
docker build -f docker/backend.Dockerfile -t registry.example.com/daou-backend:<commit> .
docker build -f docker/frontend.Dockerfile -t registry.example.com/daou-frontend:<commit> .
```

Use immutable image tags based on a release or commit. Do not deploy `latest` without a controlled release process.

## Release order

1. Back up the database.
2. Build and scan both images.
3. Run `python manage.py migrate --noinput` once in a release job.
4. Run `python manage.py collectstatic --noinput` once when required.
5. Start or roll out backend containers with migration switches disabled.
6. Start or roll out frontend containers.
7. Verify `/api/health/`, login, form submission, email delivery, and the admin area.
8. Monitor errors and latency during the rollout.

## Launch gates

- `npm test` succeeds.
- JavaScript and Python dependency audits succeed.
- Production environment passes `npm run check:deploy`.
- Database backup and restore have been tested.
- Email verification and password reset work with the real provider.
- HTTPS, secure cookies, HSTS, CORS, and CSRF origins are correct.
- Real inventory, image rights, policies, and company contact information are approved.
- Staff use individual accounts and multi-factor authentication at the identity/provider layer where available.
