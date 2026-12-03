# Deployment Guide

Target architecture: **Vercel** (React frontend) → rewrite → **Render** (Express API) → **Neon** (PostgreSQL).

> Status: everything below is **prepared but not yet exercised on real hosting**. Items marked
> ⚠️ *unverified* depend on provider behaviour that could only be confirmed by deploying.

## 1. Why the browser talks to `/api` on the frontend's own origin

The backend authenticates with an HTTP-only cookie (`pv_session`, `SameSite=Lax`, `Secure` in production)
and only accepts state-changing requests whose `Origin` header exactly equals `FRONTEND_ORIGIN`.
Reading the code (`backend/src/app.ts`, `middleware/origin-check.ts`, `auth/session.ts`) showed:

| Finding | Consequence |
| --- | --- |
| There is **no CORS middleware** | A cross-origin frontend could not read API responses or pass preflight. |
| The session cookie is `SameSite=Lax` | Browsers do not send it on cross-site `fetch` calls (`*.vercel.app` → `*.onrender.com`). |

Instead of weakening the cookie (`SameSite=None`) and adding CORS, the frontend calls **relative `/api/...`
URLs** and Vercel forwards them to Render with a rewrite (`vercel.json`). The browser only ever sees one origin, so:

- the cookie stays `HttpOnly; Secure; SameSite=Lax`, scoped to the frontend's domain;
- no CORS configuration is needed;
- `Origin` on writes is the Vercel domain, which is what `FRONTEND_ORIGIN` must equal.

Locally, the Vite dev server (`frontend/vite.config.ts`) plays the same role as the Vercel rewrite.

## 2. One-time preparation (do this first)

The workspace now contains a `frontend` package, so the lockfile must be regenerated. `npm ci` (used by `render.yaml`) fails on a stale lockfile.

```powershell
npm install
git add package-lock.json
git commit -m "chore: update lockfile for frontend workspace"
```

Then verify locally (see the README "Local verification" commands) before deploying.

## 3. Backend on Render

1. Push the branch, then in Render choose **New → Blueprint** (uses `render.yaml`) or create a **Web Service** manually with:
   - Build command: `npm ci && npm run build:shared && npm run build:backend`
   - Start command: `npm run start -w @prompt-vault/backend`
   - Health check path: `/api/health` (liveness). `/api/health/ready` additionally checks the database.
   - Node version: 22.18.0 or newer (`NODE_VERSION`).
2. Set environment variables (never commit them):

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` (enables the `Secure` cookie flag) |
| `DATABASE_URL` | Neon **pooled** connection string |
| `DIRECT_URL` | Neon **direct** connection string — required at **build** time as well |
| `FRONTEND_ORIGIN` | Exact frontend origin, e.g. `https://your-app.vercel.app` — scheme + host, **no trailing slash** |
| `LOG_LEVEL` | `info` |
| `TRUST_PROXY` | See section 5 |

3. Database migrations are **not** run automatically. If the schema changed, run from your machine with `DIRECT_URL` in `backend/.env`:
   `cd backend` then `npx prisma migrate deploy` (Prisma picks up `prisma.config.ts` from the current directory). Do not use development credentials in production.
4. Free-tier services sleep when idle; the first request after a pause can take a long time and may surface as a gateway error through Vercel. ⚠️ *unverified*

## 4. Frontend on Vercel

1. Edit **`vercel.json`**: replace `REPLACE-WITH-YOUR-BACKEND-HOST.onrender.com` with your Render hostname. `vercel.json` cannot read environment variables, so this edit is required (until then, API calls intentionally fail).
2. Import the repository in Vercel with **Root Directory = repository root** and Framework Preset **Other**. `vercel.json` already sets install/build commands and `outputDirectory: frontend/dist`.
3. No frontend environment variables are needed. Leave `VITE_API_BASE_URL` unset so the default `/api` is used. Never put secrets in `VITE_*` variables: they are public.
4. After the first deploy, copy the production URL into Render's `FRONTEND_ORIGIN` and restart the API. (Requests from any other origin, including Vercel preview URLs, are rejected with `403 ORIGIN_NOT_ALLOWED`; test on the production URL or add a custom domain.)

Recommended order: Render (get hostname) → edit `vercel.json` → Vercel deploy (get URL) → set `FRONTEND_ORIGIN` → restart Render.

## 5. `TRUST_PROXY`

Auth routes are rate limited to 10 requests per 15 minutes **per `req.ip`**. Behind Vercel + Render, Express only sees proxy addresses unless told how many proxies to trust, so:

- **Unset (default):** every visitor shares one IP, i.e. a single global bucket of 10 login/register attempts per 15 minutes. Safe, but unusable beyond a demo. Express-rate-limit may also log a warning about `X-Forwarded-For`.
- **Too high:** a client can send a forged `X-Forwarded-For` and evade the limit.
- `TRUST_PROXY=true` is **rejected at startup** on purpose (it trusts every hop).

For `Browser → Vercel rewrite → Render load balancer → API`, the hop count is probably `2`, but this depends on how Vercel and Render set `X-Forwarded-For`. ⚠️ *unverified — confirm after deploying:* set `TRUST_PROXY=2`, then attempt logins from two different networks and confirm their failures are counted independently, and that one network gets `429` after 10 attempts.

Known residual risk: the Render URL is public, so requests that bypass Vercel have a shorter proxy chain than `TRUST_PROXY` assumes and could forge their IP. Mitigations (not implemented): keep the Render hostname private/unguessable, restrict inbound access, or have the edge add a secret header the API checks.

## 6. Post-deploy verification (manual)

1. Open the site, register, and in DevTools → Application → Cookies confirm `pv_session` is `HttpOnly`, `Secure`, `SameSite=Lax`, with the Vercel domain.
2. Refresh the page: you must stay signed in.
3. Create/edit/delete a prompt; confirm no request in the Network tab goes to the Render hostname directly (all are `/api/...`).
4. Log out; confirm `/api/auth/me` returns 401 afterwards.
5. Run the full list in `docs/MANUAL_TEST_CHECKLIST.md`.

## 7. Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| `403 ORIGIN_NOT_ALLOWED` on writes | `FRONTEND_ORIGIN` differs from the browser's origin (trailing slash, `http` vs `https`, preview URL). |
| `415 JSON_REQUIRED` | A request without `Content-Type: application/json` (the bundled client always sends it on non-GET). |
| API calls fail / 404 on `/api/...` | `vercel.json` placeholder not replaced, or rewrite order changed. |
| Signed out on every refresh | Cookie not set: `NODE_ENV` ≠ `production` over HTTPS, or the API was reached cross-site. |
| Build fails on `prisma generate` | `DIRECT_URL` missing in the **build** environment. |
| `npm ci` lockfile error | Lockfile not regenerated (section 2). |
| `429` for everyone | `TRUST_PROXY` unset behind a proxy (section 5). |

## 8. Alternative (not implemented): cross-origin API

Serving the API from a different site would require: a CORS middleware allowing only `FRONTEND_ORIGIN` with `credentials: true`
(including `OPTIONS` handling), `SameSite=None; Secure` cookies (weaker CSRF posture, increasingly blocked as third-party cookies),
and `VITE_API_BASE_URL` set to the API URL. Using a custom domain with subdomains of the same site (e.g. `app.example.com` + `api.example.com`) would keep
`SameSite=Lax` working but still needs CORS. None of this is implemented.
