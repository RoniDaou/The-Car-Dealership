# Daou Motors

A modern full-stack vehicle dealership platform built with **Next.js** and **Django REST Framework**. The platform allows customers to browse available vehicles and seamlessly request a **test drive**, **rental**, **purchase**, or **trade-in** through a secure authentication system. It is designed with scalability, security, and production deployment in mind.

## Features

- Modern responsive vehicle showroom
- Search, filter, and browse available inventory
- Individual vehicle detail pages
- Vehicle image galleries
- Four customer actions:
  - Test Drive
  - Rent
  - Buy
  - Trade-In
- Secure JWT authentication
- Customer registration and login
- User profile management
- Protected customer dashboard
- Django administration panel
- REST API with OpenAPI/Swagger documentation
- PostgreSQL database
- Redis caching and request throttling
- Docker support for local development and production
- Production-ready architecture with HTTPS support

---

# Tech Stack

| Layer | Technology |
|--------|------------|
| Frontend | Next.js, React, TypeScript |
| Backend | Django, Django REST Framework |
| Database | PostgreSQL |
| Cache | Redis |
| Authentication | JWT |
| Deployment | Docker, HTTPS |

---

# Project Structure

```text
Daou-Motors/
├── backend/
│   ├── config/
│   ├── dealership/
│   │   ├── api/
│   │   ├── migrations/
│   │   ├── tests/
│   │   ├── admin.py
│   │   └── models.py
│   ├── .env.example
│   ├── manage.py
│   └── requirements*.txt
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── public/
│   ├── .env.example
│   └── package.json
│
├── docker/
├── scripts/
├── .github/workflows/
├── compose.yaml
├── package.json
└── README.md
```

The repository excludes dependencies, virtual environments, local databases, caches, build artifacts, editor files, and secret configuration files.

---

# Quick Start (Docker)

## 1. Install

- Docker Desktop
- Git (optional)

---

## 2. Create Environment File

Windows

```powershell
Copy-Item .env.example .env
```

macOS / Linux

```bash
cp .env.example .env
```

Update at least:

```dotenv
POSTGRES_PASSWORD=your-password
DJANGO_SECRET_KEY=your-secret-key
CONTACT_EMAIL=your@email.com
CONTACT_PHONE=+961...
```

---

## 3. Start the Application

```bash
docker compose up --build -d
```

Services:

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:8000 |
| PostgreSQL | Internal Docker Network |
| Redis | Internal Docker Network |

---

## 4. Create an Administrator

```bash
docker compose exec backend python manage.py createsuperuser
```

Useful URLs

Website

```
http://localhost:3000
```

Admin

```
http://localhost:8000/admin/
```

API Health

```
http://localhost:3000/api/health/
```

API Documentation

```
http://localhost:8000/api/docs/
```

---

## 5. Stop

```bash
docker compose down
```

Delete database volumes

```bash
docker compose down -v
```

---

# Local Development

Requirements

- Node.js 22+
- npm 10+
- Python 3.11+
- PostgreSQL

Create the database

```sql
CREATE USER daou WITH PASSWORD 'password';
CREATE DATABASE daou_motors OWNER daou;
```

Copy

```
backend/.env.example
```

to

```
backend/.env
```

then update the PostgreSQL credentials.

Install everything

```bash
npm run setup
```

Run the project

```bash
npm run dev
```

Create an administrator

```bash
npm run admin:create
```

---

# Available Commands

| Command | Description |
|---------|-------------|
| npm run setup | Install and initialize the project |
| npm run dev | Run frontend and backend |
| npm run build | Build frontend |
| npm run check | Run project checks |
| npm test | Run all tests |
| npm run migrate | Apply migrations |
| npm run admin:create | Create admin account |
| npm run schema | Generate OpenAPI schema |
| npm run clean | Remove caches and builds |
| npm run clean:all | Remove environments and caches |

---

# Customer Workflow

The inventory is publicly accessible.

A visitor can browse vehicles without creating an account.

When selecting a vehicle, the customer may choose one action:

- Test Drive
- Rent
- Buy
- Trade-In

Authentication is only required when submitting one of these requests.

After login or registration, the customer is automatically redirected back to the selected vehicle.

Administrator accounts cannot be created through the website and must be created using:

```bash
npm run admin:create
```

or

```bash
python manage.py createsuperuser
```

---

# Production Checklist

Before deployment:

- Configure managed PostgreSQL
- Configure Redis
- Disable Django Debug
- Configure HTTPS
- Configure SMTP or transactional email
- Set production CORS and CSRF origins
- Store secrets as environment variables
- Run database migrations
- Enable monitoring and backups
- Run the complete test suite

For detailed deployment instructions, see:

```
docs/DEPLOYMENT.md
```

For the audited application behavior:

```
docs/FEATURE_AUDIT.md
```
