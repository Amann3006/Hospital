# MediOrbit

> Intelligent Hospital Care & Appointment Platform — Synchronized React Context & Custom Hooks, Centralized Axios + Vite Proxy, Secure HTTP-Only JWT Cookies, RBAC & Single-Command Production Deployment

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions%20%2B%20MongoDB%207-5eead4?style=flat-square&labelColor=0a1124)](#github-actions-ci)
[![Tests: 64 Passed](<https://img.shields.io/badge/tests-64%20passed%20(37%20server%20%2B%2027%20client)-6ee7b7?style=flat-square&labelColor=0a1124>)](#testing-instructions--results)
[![Client: React 19 + Vite 6 + TS](https://img.shields.io/badge/client-React%2019%20%7C%20Vite%206%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#architecture-overview)
[![Server: Express 4 + Mongoose 8 + TS](https://img.shields.io/badge/server-Express%204%20%7C%20Mongoose%208%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#architecture-overview)

---

## Project Overview

**MediOrbit** is a production-minded MERN hospital appointment booking platform with three role-based workspaces (**Patient**, **Doctor**, **Hospital Administrator**) fully synchronized with real Express + MongoDB APIs:

- **Centralized Axios layer** (`client/src/api/axiosInstance.ts`, `endpoints.ts`) using relative `/api` requests through the **Vite dev proxy**, `withCredentials: true`, request timeout (`15s`), automatic `X-CSRF-Token` attachment, and typed error classification
- **Shared React Context API** (`AuthContext`, `AppointmentContext`, `DoctorContext`) paired with **custom hooks** (`useAuth`, `useAppointments`, `useDoctors`, `useDashboard`, `useAsync`)
- **Strict `useEffect` hygiene**: `AbortController` cleanup, request-sequence stale-response protection, React Strict Mode safety, and derived state calculated during render with `useMemo`
- **Single-request dashboard hydration**: each dashboard calls `GET /api/dashboard/{patient|doctor|admin}` once on load and hydrates both `AppointmentContext` and `DoctorContext`, avoiding duplicate fetches
- **HTTP-only JWT cookies**, database-backed `isActive` / `tokenVersion` verification, double-submit CSRF protection (`crypto.timingSafeEqual`), strict Zod input validation, and role/ownership enforcement on every route
- **Single-command production deployment** (`npm run build && npm start`)

---

## Frontend → Backend Data Flow (Day 11)

```mermaid
flowchart LR
  C["React Component\n(Patient / Doctor / Admin Dashboard)"] --> H["Custom Hook\n(useDashboard / useAppointments / useDoctors / useAsync)"]
  H --> CTX["Context Provider\n(AuthContext / AppointmentContext / DoctorContext)"]
  CTX --> SVC["Axios Service\n(dashboardService / appointmentService / doctorService / authService)"]
  SVC --> AX["axiosInstance\n(baseURL: /api, withCredentials, CSRF header, timeout)"]
  AX --> PX["Vite Dev Proxy\n(/api -> VITE_PROXY_TARGET :5000)"]
  PX --> MW["Express Middleware\n(cors -> csrfProtect -> authenticate -> authorize -> validate)"]
  MW --> CTRL["Controller & Service\n(ownership checks + business rules)"]
  CTRL --> DB[("MongoDB\n(Mongoose + unique slot index)")]
```

---

## Authentication Flow Diagram

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (React + Axios)
  participant S as Express API
  participant DB as MongoDB

  Note over B,S: Session Restoration (App Load)
  B->>S: GET /api/auth/me (withCredentials: true, HttpOnly cookie, AbortSignal)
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

## Architecture Overview

### Frontend API, Context & Hooks (`client/src/`)

| Layer         | File(s)                                                                                        | Responsibility                                                                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API**       | `api/axiosInstance.ts`, `api/endpoints.ts`                                                     | Centralized Axios client (`VITE_API_BASE_URL \|\| '/api'`, `withCredentials: true`, `15s` timeout, CSRF header interceptor, global `401` handler). |
| **Services**  | `services/{auth,appointment,doctor,dashboard}Service.ts` (+ `api.ts` re-export)                | Typed HTTP wrappers accepting optional `AbortSignal` on reads. Zero hardcoded localhost URLs.                                                      |
| **Errors**    | `utils/errors.ts`                                                                              | `classifyApiError()` classifies `network`, `timeout`, `unauthorized`, `forbidden`, `not_found`, `conflict`, `validation`, `rate_limited`, `server`. |
| **Context**   | `context/AuthContext.tsx`, `AppointmentContext.tsx`, `DoctorContext.tsx` (+ `*ContextObject.ts`) | Shared session, appointment collection/mutations, and doctor directory/filters. Modal visibility and form inputs stay local to components.         |
| **Hooks**     | `hooks/useAuth.ts`, `useAppointments.ts`, `useDoctors.ts`, `useDashboard.ts`, `useAsync.ts`     | Reusable hooks encapsulating context access, async lifecycles, derived filter options (`useMemo`), and role-aware dashboard hydration.             |
| **UI States** | `components/common/Loader.tsx`, `ErrorMessage.tsx`, `Skeleton.tsx`, `EmptyState.tsx`           | `Loader`, `InlineRefreshBadge`, classified `ErrorMessage` with Retry, `DashboardSkeleton`, `AppointmentCardSkeleton`, `TableSkeleton`, `EmptyState`. |

### Vite Development Proxy (`client/vite.config.ts`)

During `npm run dev`, the browser communicates exclusively with `http://localhost:5173/api/*`. Vite proxies `/api` requests server-side to `VITE_PROXY_TARGET` (default `http://localhost:5000`), keeping cookies same-origin in development with zero hardcoded backend URLs in client bundles.

### `useEffect` Dependency & Cleanup Strategy

| Location                          | Dependencies             | Why it exists                                                                | Cleanup / Safety                                                          |
| --------------------------------- | ------------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `AuthContext.tsx` (restore)       | `[]`                     | Restore session once on mount from the `HttpOnly` JWT cookie (`GET /auth/me`). | `AbortController.abort()` + request ID guard (Strict Mode safe).          |
| `AuthContext.tsx` (401 listener)  | `[]`                     | Subscribe to global `401` expiry callbacks from `axiosInstance`.             | Returns `unsubscribe()` from `registerUnauthorizedHandler`.               |
| `AppointmentContext.tsx`          | `[]` (keyed by `userId`) | Abort in-flight appointment requests on unmount or account switch.           | Keying `<AppointmentStore key={userId}>` resets state without `setState` in effect. |
| `DoctorContext.tsx`               | `[]`                     | Abort in-flight doctor list/detail requests on unmount.                      | Separate `listControllerRef` & `detailControllerRef` + request ID guards. |
| `useDashboard.ts`                 | `[role, applyResponse]`  | Fetch role-specific dashboard payload when dashboard mounts or role changes. | `AbortController.abort()` + request ID guard; loading derived from `loadedRole !== role`. |
| `useAsync.ts`                     | `[cancel]`               | Cancel active async operation if consuming component unmounts.               | Aborts controller and increments request ID counter.                      |
| `BookAppointmentModal.tsx`        | `[lookupKey, doctorId, appointmentDate]` | Fetch real-time open slots for the selected doctor and date. | `AbortController.abort()` prevents stale slot lists on rapid switching.   |

> **No derived state in `useEffect`:** Filtered appointments, filtered doctors, department counts, specialization options, and dashboard loading flags are computed directly during render via `useMemo` or boolean expressions.

### Preserving Visible Data During Background Refreshes

`useDashboard` separates initial load (`isLoading`) from subsequent mutation refreshes (`isRefreshing`). When a patient books/cancels/reschedules an appointment, a doctor confirms a visit, or an admin pauses a clinician, the dashboard displays a subtle `InlineRefreshBadge` while keeping existing cards and tables mounted — zero blank screens or full-page flicker.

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

---

## API Endpoints & Role Permissions Matrix

| Resource / Action                               |              Patient               |                   Doctor                   |    Admin    |
| ----------------------------------------------- | :--------------------------------: | :----------------------------------------: | :---------: |
| `GET /api/health`                               |               Public               |                   Public                   |   Public    |
| `POST /api/auth/register` _(always `patient`)_  |               Public               |                   Public                   |   Public    |
| `POST /api/auth/login`                          |               Public               |                   Public                   |   Public    |
| `GET /api/auth/me`, `POST /api/auth/logout`     |            Own session             |                Own session                 | Own session |
| `GET /api/doctors`, `/:id`, `/:id/availability` |               Public               |                   Public                   |   Public    |
| `GET /api/appointments` _(status/date query)_   |        Own only (`patient`)        |     Assigned only (`doctor` profile)       |     All     |
| `POST /api/appointments`                        |            Own booking             |            `403 Forbidden`                 | `403 Forbidden` |
| `GET /api/patients/me`                          |            Own profile             |                Own profile                 | Own profile |
| `GET /api/patients/:patientId/appointments`     |      Own only (`403` others)       |               `403`                        |     All     |
| `GET/PATCH /api/appointments/:id`               | Own only (cannot confirm/complete) | Assigned doctor only (`403` other doctors) |     All     |
| `PATCH /api/appointments/:id/cancel`            |              Own only              |            Assigned doctor only            |     All     |
| `PATCH /api/doctors/me/availability`            |                 —                  |                Own profile                 |      —      |
| `POST /api/doctors`, `PATCH /api/doctors/:id`   |                 —                  |                     —                      |   Allowed   |
| `GET /api/dashboard/patient`                    |              Allowed               |                     —                      |   Allowed   |
| `GET /api/dashboard/doctor`                     |                 —                  |                  Allowed                   |   Allowed   |
| `GET /api/dashboard/admin`                      |                 —                  |                     —                      |   Allowed   |

---

## Security Audit Findings & Fixes

| #   | Severity   | Finding                                                                     | Resolution                                                                                                                               |
| --- | ---------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **High**   | JWT stored in `localStorage` & sent as Bearer header (XSS exposure)         | Migrated to HttpOnly cookies + `withCredentials: true`; verified zero Web Storage references in `client/src`.                            |
| 2   | **High**   | Any `doctor` could view/edit/cancel another doctor's appointments           | `ensureCanAccessAppointment()` verifies `doctorProfile._id === appointment.doctor`.                                                     |
| 3   | **High**   | `authenticate` trusted decoded JWT without checking DB state                | Queries `UserModel` on every request for existence, `isActive !== false`, `tokenVersion`, and fresh DB role.                             |
| 4   | **Medium** | `jwt.verify()` did not restrict algorithm, issuer, or audience              | Enforced `HS256`, `issuer: 'mediorbit-api'`, `audience: 'mediorbit-client'`, strict `{ sub, role, tv }` claim checks.                    |
| 5   | **Medium** | Missing CSRF protection for cookie-authenticated mutations                  | Added `csrfProtect` (Origin check + `crypto.timingSafeEqual` double-submit token).                                                       |
| 6   | **Medium** | Missing logout revocation & brute-force rate limiting                       | Added `POST /api/auth/logout` (`$inc tokenVersion` + matching `clearCookie`) and `authRateLimiter` (`429` + `Retry-After`).              |
| 7   | **Medium** | Pre-existing MongoDB user documents lacked `isActive`/`tokenVersion`        | Handled `user.isActive === false` and `user.tokenVersion ?? 0` safely; updated `seed.ts`.                                                |
| 8   | **Low**    | Combined `auth.ts` middleware; missing `PublicRoute`/`RoleBasedRoute`       | Split into `authenticate.ts` & `authorize.ts`; added dedicated `PublicRoute` & `RoleBasedRoute`.                                         |
| 9   | **Medium** | `POST /api/appointments` lacked explicit `authorize('patient')` guard       | Added `authorize('patient')` on `POST /api/appointments` so doctor/admin tokens cannot create patient bookings (verified with test).     |
| 10  | **Low**    | Missing role-scoped `GET /api/appointments` collection endpoint             | Added `GET /api/appointments` with strict Zod query validation (`status`, `date`) and role-based ownership scoping.                      |
| 11  | **Medium** | Doctor dashboard `totalPatients` called `String()` on populated `patient`   | Fixed `getDoctorDashboard()` to extract `patient._id`, ensuring accurate unique patient statistics.                                      |

**Frontend hygiene check:** Zero `localStorage`/`sessionStorage`, zero `dangerouslySetInnerHTML`, zero backend secrets (`JWT_SECRET`, `MONGODB_URI`), and zero hardcoded `localhost` API URLs in `client/src/`.

---

## Testing Instructions & Results

```bash
npm run check-types
npm run lint
npm test
npm run build
```

Verified on **2027-01-02**:

- **`npm run check-types` (`server` + `client`):** Exit `0`
- **`npm run lint` (`server` + `client`):** Exit `0` (0 errors, 0 warnings — including React Hooks v7 `react-hooks/set-state-in-effect`)
- **`npm test`:** **64 / 64 tests passed**
  - **Server (`vitest run`):** **10/10 files, 37/37 passed** (`40.80 s`) — includes `GET /api/appointments` role scoping, `POST /api/appointments` RBAC (`403` for doctor), invalid query rejection (`400`), doctor `totalPatients` accuracy, duplicate slot `409` race protection, and full `security.test.ts` suite
  - **Client (`vitest run`):** **8/8 files, 27/27 passed** (`15.29 s`) — includes:
    - `axiosInstance.test.ts` (baseURL, `withCredentials`, timeout, CSRF mutation-only header, global `401` handler, error classification & cancellation)
    - `useAsync.test.ts` (idle/loading/success/empty, failure + retry, stale response ignored, `AbortSignal` abort on unmount)
    - `contexts.test.tsx` (`AuthProvider` restore + `retrySession`, `AppointmentProvider` create/cancel + `mutationVersion`, `DoctorProvider` fetch/search/derived specializations/empty results)
    - `dashboards.integration.test.tsx` (Patient cancel + refresh sync, Doctor confirm + refresh sync, Admin doctor pause + refresh sync)
    - Existing `PatientDashboard.test.tsx`, `AuthForms.test.tsx`, `AppointmentSection.test.tsx`, `DashboardComponents.test.tsx`
- **Production build (`npm run build`):**
  - Client (`tsc -b && vite build`): **`5.21 s`** (`dist/assets/index-enRrT0Cl.js` `426.96 kB` / gzip `131.42 kB`, `index-CCK2xOWS.css` `45.28 kB` / gzip `7.86 kB`)
  - Server (`tsc -p tsconfig.json`): Exit `0`
- **Live production startup probe (`NODE_ENV=production COOKIE_SECURE=false PORT=5099 node server/dist/server.js`):**
  ```json
  { "startupMs": 2034, "health": 200, "rootSpa": 200, "unauthMe": 401 }
  ```

---

## Performance Measurements (Actual)

**Environment:** Windows (`win32`, `x64`), Node `v24.15.0`, `NODE_ENV=production`, `bcrypt` cost=10, local in-memory MongoDB (`server/scripts/benchmark.ts`). Measured **2027-01-02**.

- **Benchmark startup (DB connect + index sync + listen):** **`1234.35 ms`**
- **Requests on initial dashboard load:** **`2` total** (`GET /api/auth/me` once at app mount + `GET /api/dashboard/{role}` once per dashboard mount — hydrates stats, appointments, and doctors in a single round-trip)
- **Test execution:** Server `40.80 s` (37 tests), Client `15.29 s` (27 tests)
- **Client production build:** **`5.21 s`**

| Endpoint                                              | Samples | Avg Wall (ms) | Min–Max (ms) | Avg `X-Response-Time-Ms` |
| ----------------------------------------------------- | ------: | ------------: | -----------: | -----------------------: |
| `GET /api/health` (unauthenticated baseline)          |      20 |      **1.61** |    0.93–2.77 |                 **0.23** |
| `GET /api/auth/me` (cookie JWT + DB user check)       |      20 |      **5.96** |    4.46–8.49 |                 **4.43** |
| `GET /api/doctors?search=cardio` (doctor search)      |      20 |      **5.61** |    4.74–9.18 |                 **4.15** |
| `GET /api/dashboard/patient` (full hydration)         |      20 |     **12.38** |   9.83–15.20 |                **10.74** |
| `GET /api/appointments` (patient-scoped list)         |      20 |     **13.71** |   9.96–48.08 |                **11.92** |
| `GET /api/dashboard/admin` (hospital stats agg)       |      20 |     **14.01** |  12.27–19.23 |                **12.36** |
| `POST /api/auth/login` (`bcrypt` cost=10 + cookies)   |      10 |     **94.83** |  89.96–98.42 |                **92.96** |
| `POST /api/auth/logout` (missing CSRF → `403`)        |      20 |      **1.16** |    0.74–2.97 |                 **0.27** |

_(Single-shot `POST /api/auth/register`: **`218.12 ms`** wall / **`162.77 ms`** middleware.)_

---

## One-Command Development & Production

```bash
# Install dependencies (root + client + server)
npm install && npm run install:all

# Development (frontend :5173 + Vite proxy + backend :5000)
npm run dev

# Seed demo accounts (password: MediOrbit123)
npm run seed

# Run checks & automated tests
npm run check-types
npm run lint
npm test

# Production build & single-server startup
npm run build
COOKIE_SECURE=false npm start   # PowerShell: $env:COOKIE_SECURE="false"; npm start
```

_(In HTTPS production behind TLS, omit `COOKIE_SECURE` so it defaults to `true`.)_

## GitHub Actions CI

Every push and pull request to `main` runs `.github/workflows/ci.yml`:
- **Server job** (with live MongoDB 7 service): `npm ci` → `typecheck` → `lint` → `build` → `npm test`
- **Client job:** `npm ci` → `typecheck` → `lint` → `npm test` → `build`
