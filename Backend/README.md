# TenantOS backend

TenantOS is a multi-tenant SaaS application with an Express API, a React/Vite client, and a shared HTTP server. The API supports company registration and email verification, authentication, tenant-scoped employee and role management, billing, audit logs, notifications, and platform administration.

## Requirements

- Node.js 22.18 or newer (for built-in TypeScript type stripping)
- MongoDB is optional; without `MONGODB_URI`, the API uses a persistent local JSON store

## Backend layout

- `server.ts` starts the API and HTTP server, attaches Socket.IO, and serves the Vite client in development or the built client in production.
- `src/server/app.ts` configures Express, health endpoints, security middleware, and API routes.
- `src/server/routes/` contains the auth, tenant, employee, RBAC, billing, observability, and super-admin endpoints.
- `src/server/db/` contains persistence and seed data.
- `src/server/services/` contains email, cryptography, and activity-log helpers.
- `tests/security.test.ts` exercises authentication, tenant isolation, RBAC, billing limits, and security behavior.

## Configuration

The server loads environment variables through `dotenv/config`. Create a `Backend/.env` file and configure the variables you need:

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port; defaults to `3000` |
| `NODE_ENV` | Set to `production` to serve `client/dist` |
| `MONGODB_URI` | Optional MongoDB connection string; otherwise local JSON persistence is used |
| `TENANTOS_DB_PATH` | Optional path for the local JSON database |
| `CORS_ORIGINS` | Comma-separated allowed browser origins; defaults to `http://localhost:3000` |
| `APP_URL` | Optional additional allowed origin and production HTTPS URL |
| `JWT_ACCESS_SECRET` | Access-token signing secret; set a unique secret outside local development |
| `JWT_REFRESH_SECRET` | Refresh-token signing secret; set a unique secret outside local development |
| `SUPER_ADMIN_EMAIL` | Optional email for the seeded super-admin account |
| `SUPER_ADMIN_PASSWORD` | Optional password for the seeded super-admin account |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Configure SMTP delivery for email |
| `SMTP_FROM` | Optional sender address; defaults to `TenantOS <no-reply@tenantos.io>` |

Never commit `.env` files or expose server secrets to the client.

## API overview

All API routes are under `/api`.

| Prefix | Purpose |
| --- | --- |
| `/health`, `/health/live`, `/health/ready` | Liveness and readiness checks |
| `/auth` | Registration, email verification, login, sessions, and password recovery |
| `/tenants` | Tenant profile, settings, dashboard, and workspaces |
| `/employees` | Employee management and invitations |
| `/rbac` | Roles and permissions |
| `/billing` | Plans and subscriptions |
| `/observability` | Audit logs and notifications |
| `/superadmin` | Platform overview and tenant status management |

Most tenant routes require authentication and permissions. Tenant identity is derived from the authenticated session; client-supplied tenant identifiers are not trusted for access control.

## Running and tests

Install backend dependencies from `Backend`:

```powershell
npm install
npm run dev
```

In another terminal, install the client dependencies from `client` and start the client if needed:

```powershell
npm install
npm run dev
```

The backend runs on port `3000` by default and starts the Vite client middleware in development. Run `npm run check` for syntax checks and `npm test` for the security integration tests.
