# PromptVault

PromptVault is a secure prompt management platform designed to help users create, organize, version, and manage reusable AI prompts.

> **Project status:** Backend and React frontend are implemented. The frontend has been type-checked and unit-tested for its pure logic in an offline authoring environment, but its full build and live end-to-end behaviour must be verified locally (see [Local verification](#local-verification)). AI execution is planned.

## Current Features

- **Authentication:** User registration, login, logout, and authenticated user details.
- **Session security:** Random session tokens, hashed token storage, and HTTP-only cookies.
- **Prompt management:** Create, view, search, update, and delete prompts.
- **Prompt versioning:** Content changes create new prompt versions.
- **Variables:** Detect and validate prompt placeholders and variable definitions.
- **Categories:** Create, list, rename, and delete personal categories.
- **Favorites:** Add, list, and remove favorite prompts.
- **Collections:** Create and manage collections, and add or remove prompts.
- **Ownership checks:** Protected resources are scoped to the authenticated user.
- **Health checks:** Liveness and database readiness endpoints.
- **Frontend:** React + Vite + Tailwind app with login/registration, dashboard, prompt CRUD with search, category/tag filters and pagination, a prompt editor with automatic `{{variable}}` detection, favorites, categories, collections and light/dark theme. See [Frontend Notes](docs/FRONTEND.md) for the API limitations it works around.
- **Validation and error handling:** Request validation, structured errors, request IDs, and security middleware.

## Technology Stack

| Area | Technologies |
|---|---|
| Backend | Node.js, TypeScript, Express 5 |
| Database | PostgreSQL, Neon |
| ORM | Prisma 7 |
| Authentication | Argon2id, HTTP-only session cookies |
| Validation | Zod |
| Logging | Pino |
| Security middleware | Helmet, Origin and JSON content-type checks |
| Testing | Node.js test runner, tsx |
| Frontend | React 19, Vite, TypeScript (strict), Tailwind CSS 4, React Router, TanStack Query |

## Repository Structure

```text
PromptVault/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── auth/
│   │   ├── config/
│   │   ├── middleware/
│   │   └── routes/
│   └── test/
├── frontend/
│   ├── src/
│   │   ├── api/          # typed fetch client and endpoint functions
│   │   ├── auth/         # session context and route guards
│   │   ├── components/   # UI primitives and layout
│   │   ├── features/     # prompt/collection components and data hooks
│   │   ├── lib/          # pure, unit-tested logic
│   │   └── pages/
│   └── test/
├── shared/
├── docs/
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_DESIGN.md
│   ├── SECURITY.md
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── FRONTEND.md
│   ├── DEPLOYMENT.md
│   └── MANUAL_TEST_CHECKLIST.md
├── render.yaml       # Render blueprint for the API
├── vercel.json       # Vercel config: static frontend + /api rewrite
├── package.json
└── README.md
```

The browser always calls the API on its own origin (`/api/...`): the Vite dev server proxies it locally and a Vercel rewrite does so in production. This keeps the `SameSite=Lax` session cookie working and needs no CORS. See [Deployment](docs/DEPLOYMENT.md).

## Getting Started

### Requirements

- Node.js 22.18.0 or later
- npm
- A PostgreSQL database
- Neon database connection strings, or compatible PostgreSQL connection strings

### 1. Clone the repository

```bash
git clone https://github.com/JayantKumar12209/Prompt-Vault.git
cd Prompt-Vault
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the backend environment example:

```powershell
Copy-Item backend/.env.example backend/.env
```

Configure the following values in `backend/.env`:

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Application environment |
| `PORT` | Backend server port |
| `FRONTEND_ORIGIN` | Allowed frontend origin |
| `LOG_LEVEL` | Application log level |
| `TRUST_PROXY` | Optional. Exact number of reverse proxies in front of the API (e.g. `1`). Unset by default (trust none). `true` is rejected. See [Deployment](docs/DEPLOYMENT.md#5-trust_proxy) |
| `DATABASE_URL` | Pooled PostgreSQL connection for application runtime |
| `DIRECT_URL` | Direct PostgreSQL connection for Prisma CLI and migrations |

Do not commit `.env` files or expose database credentials.

### 4. Apply database migrations

After configuring `DIRECT_URL`, run:

```powershell
cd backend
npx prisma migrate deploy
cd ..
```

This applies pending migrations to the configured database.

### 5. Start the backend

From the repository root:

```bash
npm run dev:backend
```

The backend runs on port `4000` by default.

## API Overview

All API routes are mounted under `/api`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health/` | Liveness check |
| GET | `/api/health/ready` | Database readiness check |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Get the authenticated user |
| POST | `/api/auth/logout` | Log out |
| GET, POST, PATCH, DELETE | `/api/prompts` | Manage prompts |
| GET, POST, PATCH, DELETE | `/api/categories` | Manage categories |
| GET, POST, DELETE | `/api/favorites` | Manage favorites |
| GET, POST, PATCH, DELETE | `/api/collections` | Manage collections |
| GET, POST, DELETE | `/api/collections/:id/prompts` | Manage collection membership |

### 6. Start the frontend

In a second terminal, from the repository root:

```powershell
npm run dev:frontend
```

Open <http://localhost:5173>. The dev server forwards `/api` to `http://localhost:4000`
(override with `VITE_DEV_API_PROXY_TARGET` in `frontend/.env`). Port 5173 is fixed on purpose:
the backend only accepts write requests whose `Origin` equals `FRONTEND_ORIGIN`.

Protected endpoints require a valid authenticated session. See [API Documentation](docs/API_DOCUMENTATION.md) for route details, request formats, and responses.

## Development Commands

Run these commands from the repository root.

| Command | Description |
|---|---|
| `npm run dev:backend` | Start the backend in development mode |
| `npm run dev:frontend` | Start the frontend dev server (port 5173) |
| `npm test` | Run shared, backend and frontend tests |
| `npm run typecheck` | Type-check shared, backend and frontend packages |
| `npm run build` | Build shared, backend and frontend packages |

## Testing

The current automated test suite covers shared utilities and backend API behavior.

The latest verified results:

- Shared tests: 8 passed
- Backend tests: 30 passed
- Total: 38 passed

The backend route tests use an injected fake Prisma client. These results verify application behavior without requiring a live database for each test. They are not a substitute for end-to-end testing against a live PostgreSQL database.

### Frontend and `TRUST_PROXY` tests

The frontend unit tests (API client, endpoint paths, validation, template/variable logic, pagination, redirect safety) and the `TRUST_PROXY` tests were added with the frontend. They use the same Node.js test runner and are not included in the figures above. Run `npm test` locally to verify them; the React components themselves have no automated tests yet and are covered by the [manual checklist](docs/MANUAL_TEST_CHECKLIST.md).

### Local verification

```powershell
npm install
npm run typecheck
npm test
npm run build
```

## Database Status

The Prisma schema has been validated and the initial migration has been applied to the configured Neon database.

The migration status check reported that the database schema is up to date.

See [Database Design](docs/DATABASE_DESIGN.md) for the data model and migration details.

## Security

Security measures currently implemented include:

- Argon2id password hashing
- Random session tokens with hashed token storage
- HTTP-only session cookies
- Authentication and resource ownership checks
- Zod request validation
- Login rate limiting
- Helmet security headers
- Origin and JSON content-type checks for state-changing requests
- Request size limit and centralized error handling

Not every planned security control has been implemented. See [Security Documentation](docs/SECURITY.md) for implementation status and remaining work.

## Documentation

- [System Architecture](docs/SYSTEM_ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [Security Documentation](docs/SECURITY.md)
- [Frontend Notes](docs/FRONTEND.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Manual Test Checklist](docs/MANUAL_TEST_CHECKLIST.md)

## Planned Work

- Verify the frontend build and complete live end-to-end testing
- Integrate server-side AI prompt execution
- Add execution history and related functionality
- Expand automated testing, including live database integration tests
- Complete deployment and production-readiness checks

## Project Disclaimer

PromptVault is an actively developed portfolio project. Features described as planned or in progress should not be considered available in the current implementation.
