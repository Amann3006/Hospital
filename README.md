# MediOrbit

> Intelligent Hospital Care & Appointment Platform — Secure HTTP-Only JWT Cookies, RBAC, Modular React Dashboards & Single-Command Production Deployment

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions%20%2B%20MongoDB%207-5eead4?style=flat-square&labelColor=0a1124)](#github-actions-ci)
[![Tests: 49 Passed](<https://img.shields.io/badge/tests-49%20passed%20(36%20server%20%2B%2013%20client)-6ee7b7?style=flat-square&labelColor=0a1124>)](#testing-instructions--results)
[![Client: React 19 + Vite 6 + TS](https://img.shields.io/badge/client-React%2019%20%7C%20Vite%206%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#technology-stack)
[![Server: Express 4 + Mongoose 8 + TS](https://img.shields.io/badge/server-Express%204%20%7C%20Mongoose%208%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#technology-stack)

---

## Project Overview

**MediOrbit** is a production-minded MERN hospital appointment booking platform with three distinct role-based workspaces (**Patient**, **Doctor**, **Hospital Administrator**) secured by:

- **HTTP-only JWT cookies** (zero tokens in `localStorage` or `sessionStorage`, zero JWTs in JSON bodies)
- **Database-backed session verification** (`isActive` status & `tokenVersion` revocation checked on every request)
- **Double-submit CSRF protection** (`mediorbit_csrf` cookie + `X-CSRF-Token` header verified via `crypto.timingSafeEqual`) + strict `Origin`/CORS allow-list
- **Separate `authenticate` & `authorize` Express middleware** + **service-level ownership checks** (doctors can only access appointments assigned to their own `Doctor` profile; patients only their own records)
- **Auth rate limiting** (`429 Too Many Requests` + `Retry-After`) and generic login failure messages
- **Single-command production deployment** (`npm run build && npm start`)

---

## Authentication Flow Diagram

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (React + Axios)
  participant S as Express API
  participant DB as MongoDB

  Note over B,S: Session Restoration (App Load)
  B->>S: GET /api/auth/me (withCredentials: true, HttpOnly cookie)
  S->>S: Verify HS256 JWT, issuer, audience, exp
  S->>DB: Fetch User (exists, isActive !== false, tokenVersion, fresh role)
  DB-->>S: Active user record
  S-->>B: 200 { user } (+ refreshes CSRF cookie if missing)

  Note over B,S: Login / Register
  B->>S: POST /api/auth/login (rate-limited, strict Zod validation)
  S->>DB: Verify bcrypt hash & account active status
  S->>S: Sign minimal JWT { sub, role, tv } (no PII/medical data)
  S-->>B: 200 { user } + Set-Cookie: mediorbit_auth (HttpOnly) + mediorbit_csrf

  Note over B,S: State-Changing Authenticated Request
  B->>S: POST/PATCH/DELETE /api/* (Cookie + X-CSRF-Token + Origin)
  S->>S: cors -> csrfProtect (Origin + timingSafeEqual) -> authenticate -> authorize -> ownership check
  S-->>B: 200/201 JSON (or 401 / 403 / 409)

  Note over B,S: Logout & Immediate Revocation
  B->>S: POST /api/auth/logout (Cookie + X-CSRF-Token)
  S->>DB: $inc user.tokenVersion (invalidates old JWT immediately)
  S-->>B: 200 + Clear-Cookie (exact matching options)
```

---

## Cookie, CSRF & CORS Configuration

| Setting    | `mediorbit_auth`                                                       | `mediorbit_csrf`                            |
| ---------- | ---------------------------------------------------------------------- | ------------------------------------------- |
| `httpOnly` | `true` (never readable by JS)                                          | `false` (echoed by Axios in `X-CSRF-Token`) |
| `secure`   | `COOKIE_SECURE` (defaults `true` in `production`, `false` in dev/test) | Matches auth cookie                         |
| `sameSite` | `'lax'`                                                                | `'lax'`                                     |
| `path`     | `'/'`                                                                  | `'/'`                                       |
| `domain`   | Only set if `COOKIE_DOMAIN` is configured                              | Matches auth cookie                         |
| `maxAge`   | Derived from `JWT_EXPIRES_IN`                                          | Derived from `JWT_EXPIRES_IN`               |

- **Clearing cookies:** `clearSessionCookies()` passes identical `{ httpOnly, secure, sameSite, path, domain? }` options so browsers delete them reliably.
- **Refresh strategy note:** Expired access tokens are **never** reused as refresh tokens. MediOrbit uses a single bounded JWT session (`JWT_EXPIRES_IN`, default `1d`) with instant `tokenVersion` revocation on logout. A separate opaque hashed refresh-token rotation table is documented as a future enhancement.
- **CORS:** Explicit allow-list via `CORS_ORIGIN` (`*` forbidden in `production`), `credentials: true`, `X-CSRF-Token` allowed, plus dynamic same-origin allowance so Express-served SPA assets load cleanly under `npm start`.

---

## Role Permissions Matrix

| Resource / Action                                      |              Patient               |                   Doctor                   |    Admin    |
| ------------------------------------------------------ | :--------------------------------: | :----------------------------------------: | :---------: |
| `POST /api/auth/register` _(always creates `patient`)_ |               Public               |                   Public                   |   Public    |
| `GET /api/auth/me`, `POST /api/auth/logout`            |            Own session             |                Own session                 | Own session |
| `GET /api/doctors`, `/:id`, `/:id/availability`        |               Public               |                   Public                   |   Public    |
| `POST /api/appointments`                               |            Own booking             |                     —                      |      —      |
| `GET /api/patients/:patientId/appointments`            |      Own only (`403` others)       |                     —                      |     All     |
| `GET/PATCH /api/appointments/:id`                      | Own only (cannot confirm/complete) | Assigned doctor only (`403` other doctors) |     All     |
| `PATCH /api/appointments/:id/cancel`                   |              Own only              |            Assigned doctor only            |     All     |
| `PATCH /api/doctors/me/availability`                   |                 —                  |                Own profile                 |      —      |
| `POST /api/doctors`, `PATCH /api/doctors/:id`          |                 —                  |                     —                      |   Allowed   |
| `GET /api/dashboard/patient`                           |              Allowed               |                     —                      |   Allowed   |
| `GET /api/dashboard/doctor`                            |                 —                  |                  Allowed                   |   Allowed   |
| `GET /api/dashboard/admin`                             |                 —                  |                     —                      |   Allowed   |

---

## Backend & Frontend Auth Structure

- **Backend (`server/src/`):**
  - `config/cookie.ts` — centralized cookie options, duration parser, CSPRNG CSRF token generation, `issueSessionCookies`, `clearSessionCookies`
  - `config/env.ts` — fail-fast Zod startup env validation (`COOKIE_SECURE`, `COOKIE_DOMAIN`, `AUTH_RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_WINDOW_MS`)
  - `utils/token.ts` — explicit `HS256`, `issuer: 'mediorbit-api'`, `audience: 'mediorbit-client'`, minimal claims `{ sub, role, tv }`
  - `middleware/authenticate.ts` — reads HttpOnly cookie, verifies JWT, queries MongoDB for existence/`isActive`/`tokenVersion`/current role
  - `middleware/authorize.ts` — reusable RBAC role guard (`401` unauth / `403` forbidden)
  - `middleware/csrfProtect.ts` — Origin validation + `timingSafeEqual` double-submit CSRF verification
  - `middleware/rateLimitAuth.ts` — sliding-window rate limiter on `/login` and `/register` (`429` + `Retry-After`)
  - `services/auth.service.ts`, `controllers/auth.controller.ts`, `routes/auth.routes.ts`
- **Frontend (`client/src/`):**
  - `services/api.ts` — Axios with `withCredentials: true` and automatic `X-CSRF-Token` header on mutations; **zero** `localStorage`/`sessionStorage` usage
  - `context/AuthContext.tsx` + `context/authContextObject.ts` + `hooks/useAuth.ts` — calls `/api/auth/me` on mount, exposes `user`, `isAuthenticated`, `isLoading`, `sessionError`, `login`, `register`, `logout`
  - `features/authentication/` — `ProtectedRoute`, `PublicRoute`, `RoleBasedRoute`, `RoleRedirect`
  - `pages/LoginPage.tsx` — show/hide password toggle, validation, loading & error states
  - `pages/RegisterPage.tsx` — confirm password, live 5-step password strength meter, **no public role selector**

---

## Security Audit Findings & Fixes

| #   | Severity   | Finding                                                               | Resolution                                                                                                                 |
| --- | ---------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1   | **High**   | JWT stored in `localStorage` & sent as Bearer header (XSS exposure)   | Migrated to HttpOnly cookies + `withCredentials: true`; verified zero Web Storage references                               |
| 2   | **High**   | Any `doctor` could view/edit/cancel another doctor's appointments     | Updated `ensureCanAccessAppointment()` to verify `doctorProfile._id === appointment.doctor`                                |
| 3   | **High**   | `authenticate` trusted decoded JWT without checking DB state          | Queries `UserModel` on every request for existence, `isActive !== false`, `tokenVersion`, and fresh DB role                |
| 4   | **Medium** | `jwt.verify()` did not restrict algorithm, issuer, or audience        | Enforced `HS256`, `issuer: 'mediorbit-api'`, `audience: 'mediorbit-client'`, strict `{ sub, role, tv }` claim checks       |
| 5   | **Medium** | Missing CSRF protection for cookie-authenticated mutations            | Added `csrfProtect` (Origin check + `crypto.timingSafeEqual` double-submit token)                                          |
| 6   | **Medium** | Missing logout revocation & brute-force rate limiting                 | Added `POST /api/auth/logout` (`$inc tokenVersion` + matching `clearCookie`) and `authRateLimiter` (`429` + `Retry-After`) |
| 7   | **Medium** | Pre-existing MongoDB user documents lacked `isActive`/`tokenVersion`  | Handled `user.isActive === false` and `user.tokenVersion ?? 0` safely; updated `seed.ts`                                   |
| 8   | **Low**    | Combined `auth.ts` middleware; missing `PublicRoute`/`RoleBasedRoute` | Split into `authenticate.ts` & `authorize.ts`; added dedicated `PublicRoute` & `RoleBasedRoute`                            |

---

## Environment Variables (`server/.env.example`)

| Variable                    | Example                               | Purpose                                                 |
| --------------------------- | ------------------------------------- | ------------------------------------------------------- |
| `NODE_ENV`                  | `development`                         | `development \| test \| production`                     |
| `PORT`                      | `5000`                                | Express port                                            |
| `MONGODB_URI`               | `mongodb://127.0.0.1:27017/mediorbit` | MongoDB URI                                             |
| `JWT_SECRET`                | _(random 64-hex string)_              | Min 32 chars; placeholder rejected                      |
| `JWT_EXPIRES_IN`            | `1d`                                  | JWT & cookie lifetime                                   |
| `CORS_ORIGIN`               | `http://localhost:5173`               | Explicit origin allow-list (`*` forbidden in prod)      |
| `COOKIE_SECURE`             | `true` (default in prod)              | Set `false` **only** for local HTTP `npm start` preview |
| `COOKIE_DOMAIN`             | _(optional)_                          | Omit for host-only cookies                              |
| `AUTH_RATE_LIMIT_MAX`       | `10`                                  | Max auth attempts per window                            |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000`                              | Rate limit window (`15 min`)                            |
| `BCRYPT_SALT_ROUNDS`        | `10`                                  | bcrypt cost factor                                      |
| `JSON_BODY_LIMIT`           | `100kb`                               | Request JSON size limit                                 |

---

## Testing Instructions & Results

```bash
npm run check-types
npm run lint
npm run test
npm run build
```

Verified on **2027-01-01**:

- **`npm run check-types` (`server` + `client`):** Exit `0`
- **`npm run lint` (`server` + `client`):** Exit `0` (0 errors, 0 warnings)
- **`npm run test`:** **49/49 tests passed**
  - **Server (`vitest run`):** **10/10 files, 36/36 passed** (`30.16 s`) — including `security.test.ts` (expired/malformed/wrong-issuer JWT, missing/bad CSRF, disallowed Origin, rate limit `429`, disabled account `403`, cross-doctor access `403`, patient/doctor attempting admin `403`)
  - **Client (`vitest run`):** **4/4 files, 13/13 passed** (`12.30 s`) — including `ProtectedRoute`, `PublicRoute`, `RoleBasedRoute`, show/hide password toggle, password strength meter, confirm password mismatch
- **Live production HTTP-only cookie probe (`COOKIE_SECURE=false NODE_ENV=production npm start`):**
  ```json
  {
    "rootStatus": 200,
    "loginStatus": 200,
    "hasTokenInBody": false,
    "hasHttpOnlyAuthCookie": true,
    "meRestoreStatus": 200,
    "missingCsrfStatus": 403,
    "logoutStatus": 200,
    "replayAfterLogoutStatus": 401
  }
  ```

---

## Performance Measurements (Actual)

**Environment:** Windows (`win32` `10.0.26300`, `x64`), 11th Gen Intel Core i5-11400H (12 cores), `16.89 GB` RAM, Node `v24.15.0`, `NODE_ENV=production`, `bcrypt` cost=10, local in-memory MongoDB `8.3.16`.

- **Production startup (benchmark script, DB + index sync + listen):** **`915.77 ms`** _(local already-running MongoDB `npm start`: **`67.8 ms`**)_
- **Single-shot `POST /api/auth/register`:** **`160.51 ms`** wall / **`116.57 ms`** middleware (`X-Response-Time-Ms`)
- **Test execution:** Server `30.16 s` (36 tests), Client `12.30 s` (13 tests)

| Endpoint                                            | Samples | Avg Wall (ms) | Min–Max (ms) | Avg `X-Response-Time-Ms` |
| --------------------------------------------------- | ------: | ------------: | -----------: | -----------------------: |
| `GET /api/health` (unauthenticated baseline)        |      20 |      **1.49** |    0.92–2.53 |                 **0.19** |
| `GET /api/auth/me` (cookie JWT + DB check)          |      20 |      **4.17** |    2.91–8.07 |                 **3.13** |
| `POST /api/auth/login` (`bcrypt` cost=10 + cookies) |      10 |     **64.74** |  61.04–66.79 |                **63.31** |
| `POST /api/auth/logout` (missing CSRF → `403`)      |      20 |      **1.05** |    0.66–4.36 |                 **0.20** |

> **Auth middleware overhead:** `GET /api/auth/me` averages `3.13 ms` vs `0.19 ms` unauthenticated baseline (~**`2.94 ms`** for JWT verification + live MongoDB `isActive`/`tokenVersion` lookup).

---

## One-Command Development & Production

```bash
# Development (frontend :5173 + backend :5000)
npm run dev

# Seed demo accounts (password: MediOrbit123)
npm run seed

# Production build & single-server startup
npm run build
COOKIE_SECURE=false npm start   # PowerShell: $env:COOKIE_SECURE="false"; npm start
```

_(In real HTTPS production behind TLS, leave `COOKIE_SECURE` unset so it defaults to `true`. Local `docs/` PDF/screenshots and `.env*` files remain excluded from Git via `.gitignore`.)_
