# Daou Motors

Production-oriented vehicle dealership platform with a Next.js storefront and a Django REST API.

## Architecture decision

Keep the current stack:

- **Frontend:** Next.js, React, TypeScript
- **Backend:** Django, Django REST Framework
- **Database:** PostgreSQL
- **Cache and throttling:** Redis
- **Deployment:** Docker containers behind HTTPS

This is a good company setup because Django provides a mature admin area, permissions, validation, and database migrations, while Next.js provides a fast public website and server rendering. PostgreSQL is the only supported database in development, testing, Docker, and production.

## Project structure

```text
Daou-Motors/
├── backend/
│   ├── config/                    # Django project settings and root URLs
│   ├── dealership/
│   │   ├── api/                   # REST API, authentication, permissions, schemas
│   │   ├── migrations/            # Database migration history
│   │   ├── tests/                 # Tests grouped by application area
│   │   ├── admin.py               # Staff admin configuration
│   │   └── models.py              # Database models
│   ├── .env.example
│   ├── manage.py
│   └── requirements*.txt
├── frontend/
│   ├── app/                       # Next.js routes and route-specific components
│   ├── components/                # Shared UI components
│   ├── lib/                       # API, authentication, storage, and types
│   ├── public/                    # Static public assets
│   ├── .env.example
│   └── package.json
├── docker/                        # Dockerfiles and backend entrypoint
├── scripts/                       # Cross-platform setup, checks, start, and cleanup
├── .github/workflows/ci.yml       # Continuous integration
├── .env.example                   # Docker Compose environment example
├── compose.yaml
├── package.json
└── README.md
```

No dependencies, virtual environments, local databases, build folders, secret files, or editor-specific files are included in the clean archive.

## Recommended setup: PostgreSQL and Redis with Docker

### 1. Install prerequisites

Install:

- Docker Desktop
- Git, if the project will be version controlled

### 2. Create the environment file

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS or Linux:

```bash
cp .env.example .env
```

Open `.env` and replace at least:

```dotenv
POSTGRES_PASSWORD=replace-with-a-long-random-password
DJANGO_SECRET_KEY=replace-with-at-least-50-random-characters
CONTACT_EMAIL=your-company-email@example.com
CONTACT_PHONE=+961...
```

### 3. Build and start everything

```bash
docker compose up --build -d
```

This starts:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`
- PostgreSQL: private Docker network
- Redis: private Docker network

### 4. Create the first administrator

```bash
docker compose exec backend python manage.py createsuperuser
```

Then open:

- Website: `http://localhost:3000`
- Admin: `http://localhost:8000/admin/`
- API health: `http://localhost:3000/api/health/`
- API documentation: `http://localhost:8000/api/docs/`

### 5. Stop the application

```bash
docker compose down
```

To also erase the local PostgreSQL and Redis volumes:

```bash
docker compose down -v
```

## Local development without full Docker

PostgreSQL is still required. This mode runs Django and Next.js on your computer while connecting to a locally installed PostgreSQL server.

### 1. Install prerequisites

- Node.js 22 or 24
- npm 10 or newer
- Python 3.11 through 3.14
- PostgreSQL 17 or another currently supported PostgreSQL release

### 2. Create the PostgreSQL role and database

Open `psql` as a PostgreSQL administrator and run:

```sql
CREATE USER daou WITH PASSWORD 'replace-with-a-strong-local-password';
CREATE DATABASE daou_motors OWNER daou;
```

Copy `backend/.env.example` to `backend/.env`, then make its `POSTGRES_PASSWORD` match the password above.

### 3. Install and initialize

```bash
npm run setup
```

The setup command installs JavaScript and Python packages, generates a unique local Django secret, applies PostgreSQL migrations, and runs initial checks. It will stop with a clear database connection error when PostgreSQL is not running or the credentials do not match.

### 4. Start both applications

```bash
npm run dev
```

Create an administrator in a second terminal:

```bash
npm run admin:create
```

## Main commands

| Command | Purpose |
| --- | --- |
| `npm run setup` | Install and initialize local development |
| `npm run dev` | Start Django and Next.js development servers |
| `npm run check` | Run fast backend and frontend checks |
| `npm test` | Run the complete validation suite and production build |
| `npm run build` | Build the frontend |
| `npm start` | Start locally with production servers after building |
| `npm run migrate` | Apply Django database migrations |
| `npm run admin:create` | Create an administrator |
| `npm run schema` | Generate and validate the OpenAPI schema |
| `npm run clean` | Delete installed packages, caches, and build output |
| `npm run clean:all` | Also delete local environment files |

## Production configuration

Before a public launch:

1. Use managed PostgreSQL and Redis services with backups and monitoring.
2. Set `DJANGO_DEBUG=false` and use secret-manager values rather than committed files.
3. Use HTTPS for the public site and API.
4. Configure SMTP or a transactional email service.
5. Set the real hostnames, CORS origins, CSRF origins, contact information, and private admin URL.
6. Run migrations as a release step before replicated backend containers start.
7. Run `npm test` and dependency audits in CI.
8. Add application error monitoring, uptime monitoring, database backups, and a restore test.

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the production environment checklist.

## Data and security notes

- The clean project contains no administrator account and no shared password.
- No fake inventory is shown when the API is unavailable.
- Customer JWTs are stored in HttpOnly cookies and protected by CSRF checks.
- Registration, login, recovery, public inquiries, and authenticated vehicle actions are rate limited.
- Operational data and transactions are staff-only.
- Replace all placeholder contact information and vehicle content before launch.

## Vehicle-first customer flow

Inventory and individual vehicle pages are public. A customer selects a car before choosing exactly one action: **Test Drive**, **Rental**, **Buy**, or **Trade-In**. Authentication is requested only when an action is opened or submitted, and successful sign-in returns the customer to the selected vehicle.

Regular customer accounts are created through the website. Administrator accounts are terminal-only and must be created with `npm run admin:create` or Django's `createsuperuser` command. The Django admin intentionally has no user-creation form.

See [`docs/FEATURE_AUDIT.md`](docs/FEATURE_AUDIT.md) for the audited behavior and validation results.
