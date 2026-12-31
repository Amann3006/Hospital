# MediOrbit

> Intelligent Hospital Care & Appointment Platform — Modular React Dashboards, Express API, Mongoose Schemas & Single-Command Production Deployment

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions%20%2B%20MongoDB%207-5eead4?style=flat-square&labelColor=0a1124)](#github-actions-ci)
[![Tests: 42 Passed](<https://img.shields.io/badge/tests-42%20passed%20(31%20server%20%2B%2011%20client)-6ee7b7?style=flat-square&labelColor=0a1124>)](#testing-instructions--results)
[![Client: React 19 + Vite 6 + TS](https://img.shields.io/badge/client-React%2019%20%7C%20Vite%206%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#technology-stack)
[![Server: Express 4 + Mongoose 8 + TS](https://img.shields.io/badge/server-Express%204%20%7C%20Mongoose%208%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#technology-stack)

---

## Project Overview

**MediOrbit** is a production-oriented MERN hospital appointment platform featuring **three distinct role-based SaaS dashboards** (**Patient**, **Doctor**, and **Hospital Administrator**) built on a modular Express + TypeScript + MongoDB backend:

- **Patient Portal:** Welcome header, stats overview, status mix bar, live appointment management (filter, reschedule, cancel), doctor discovery, live slot-verified quick booking modal, and care activity timeline.
- **Doctor Workspace:** Today's consultation queue, full patient appointment list with Confirm/Complete/Cancel controls, interactive availability schedule manager (`availableDays`, `availableSlots`, accepting toggle), and daily activity feed.
- **Admin Command Center:** Hospital-wide KPIs, department demand breakdown, doctor management table (add clinician + pause/activate), patient profiles table, and system-wide appointment monitoring.
- **Single-Command Production Serving:** `npm run build && npm start` builds both apps and serves the compiled React SPA and `/api/*` endpoints from one Express server with SPA fallback and isolated API JSON `404` responses.

---

## Component Architecture

```text
client/src/
├── components/
│   ├── common/          # Button, StatusBadge, Modal (native <dialog>), EmptyState, Skeleton, ErrorBoundary, SearchInput
│   ├── layout/          # DashboardShell, Sidebar, TopNav, UserProfileMenu, NotificationPanel, MobileNavDrawer
│   ├── dashboard/       # DashboardHeader, StatCard, StatisticsGrid, DataTable (sticky headers), ActivityTimeline
│   └── forms/           # InputField, SelectField, BookAppointmentModal, RescheduleModal
├── features/
│   ├── authentication/  # ProtectedRoute, RoleRedirect
│   ├── appointments/    # AppointmentFilters, AppointmentCard, AppointmentSection
│   ├── patient/         # StatusBreakdownBar, DoctorDiscoveryPanel
│   ├── doctor/          # TodayScheduleList, AvailabilityManager
│   └── admin/           # DepartmentBreakdown, DoctorManagementTable, PatientOverviewTable, CreateDoctorModal
├── hooks/               # useAuth, useDebounce, useDashboardFilters
├── context/             # authContextObject.ts + AuthContext.tsx
├── services/            # api.ts (Axios + Bearer interceptor), authService, doctorService, appointmentService, dashboardService
├── types/               # api, auth, doctor, appointment, dashboard
├── utils/               # formatters, errors, navigation (role-specific nav items)
├── pages/               # LoginPage, RegisterPage, PatientDashboardPage, DoctorDashboardPage, AdminDashboardPage, NotFoundPage
├── styles/index.css     # Tailwind CSS v4 midnight-navy & soft-mint tokens
├── test/                # Vitest + React Testing Library setup & 4 test suites
├── App.tsx              # Clean route tree wrapped in ErrorBoundary + AuthProvider
└── main.tsx
```

---

## Component Communication & State Management

No Redux is used — state stays explicit, minimal, and predictable:

```text
App (ErrorBoundary → BrowserRouter → AuthProvider [Context: user, token, login, register, logout])
 └── ProtectedRoute (checks isAuthenticated & allowedRoles)
      └── DashboardShell (local UI state: activeSection, mobileMenuOpen)
           ├── Sidebar / MobileNavDrawer  ← props: role, activeSection | callbacks: onSelectSection, onLogout
           ├── TopNav → SearchInput, NotificationPanel, UserProfileMenu
           └── Role Dashboard Page  [owns shared state: data, searchQuery, statusFilter, busyId, modal state]
                ├── DashboardHeader        ← props: eyebrow, title, subtitle, action
                ├── StatisticsGrid         ← props: stats[] → StatCard[]
                ├── AppointmentSection     ← props: appointments, statusFilter | callbacks: onStatusFilterChange, onCancel, onReschedule, onStatusChange
                │    ├── AppointmentFilters  (child → parent tab callback)
                │    └── AppointmentCard[]   (child → parent action callbacks)
                ├── ActivityTimeline       ← props: events[]
                └── Modals (Book / Reschedule / CreateDoctor)  (child → parent onBooked/onCreated reload)
```

- **Context API (`AuthContext`):** Strictly for global session & role state shared across guards, header, sidebar, and Axios interceptors.
- **Parent `useState` + Props:** Each dashboard page owns its search query, status filter, fetched payload, and modal toggles, passing only required slices to children.
- **Child → Parent Callbacks:** All mutations/filters bubble cleanly via callback props (`onCancel`, `onReschedule`, `onStatusChange`, `onStatusFilterChange`, `onBookDoctor`, `onToggleAvailability`).
- **Custom Hooks:** `useAuth`, `useDebounce` (prevents excessive filtering churn while typing), and `useDashboardFilters` keep components clean.
- **Real Errors (No Fake Success):** Failed requests always display actionable error banners with Retry buttons — never fabricated success data.

---

## Tailwind Design System

Defined in `client/src/styles/index.css` (`@theme`):

- **Surfaces:** `orbit-navy` (`#0a1124`), `orbit-surface` (`#111c38`), `orbit-elevated` (`#17264a`), `orbit-border` (`#24365f`)
- **Primary Accents:** `orbit-mint` (`#5eead4`), `orbit-mint-soft` (`#99f6e4`)
- **Semantic Status:** `orbit-success` (`#34d399`), `orbit-warning` (`#fbbf24`), `orbit-danger` (`#f87171`), `orbit-info` (`#38bdf8`)
- **Typography & Focus:** `orbit-ice` (`#e8f1f8`), `orbit-muted` (`#94a9c9`), consistent `2px` mint `:focus-visible` outlines
- **Accessibility:** Native `<dialog>` modals (`showModal()`, `closedby="any"`, `overscroll-behavior: contain` scroll containment), semantic `<table role="region">` sticky-header `DataTable`, labeled form controls, and ARIA tab lists.

---

## Backend Integration & Role-Based APIs

All dashboard UI views talk exclusively through `client/src/services/*.ts` (Axios base URL `VITE_API_BASE_URL || '/api'` with automatic `Authorization: Bearer <token>` interceptor):

| Module       | Endpoints                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Health       | `GET /api/health`                                                                                                                                                          |
| Auth         | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`                                                                                                      |
| Dashboards   | `GET /api/dashboard/patient`, `GET /api/dashboard/doctor`, `GET /api/dashboard/admin`                                                                                      |
| Doctors      | `GET /api/doctors`, `GET /api/doctors/:id`, `GET /api/doctors/:id/availability?date=`, `PATCH /api/doctors/me/availability`, `POST /api/doctors`, `PATCH /api/doctors/:id` |
| Patients     | `GET /api/patients/me`, `GET /api/patients/:patientId/appointments`                                                                                                        |
| Appointments | `POST /api/appointments`, `GET /api/appointments/:id`, `PATCH /api/appointments/:id`, `PATCH /api/appointments/:id/cancel`                                                 |

### Seeded Demo Accounts (`npm run seed`)

All three demo roles share password **`MediOrbit123`** _(local development only — quick-fill buttons are provided on the Login screen)_:

| Role        | Email                      | Dashboard  |
| ----------- | -------------------------- | ---------- |
| **Patient** | `aarav.mehta@example.com`  | `/patient` |
| **Doctor**  | `ananya.rao@mediorbit.dev` | `/doctor`  |
| **Admin**   | `admin@mediorbit.dev`      | `/admin`   |

---

## Environment Variables

- **Server (`server/.env` from `server/.env.example`):** `NODE_ENV`, `PORT`, `MONGODB_URI`, `JWT_SECRET` (min 32 chars), `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `BCRYPT_SALT_ROUNDS`, `JSON_BODY_LIMIT`. Resolved automatically via `import.meta.url` so `npm start` works from root.
- **Client (`client/.env` from `client/.env.example`):** `VITE_API_BASE_URL=/api` (public) and `VITE_PROXY_TARGET=http://localhost:5000` (dev-only Vite proxy target). **Never put secrets in `client/.env`.**

---

## Commands (Development, Production & Quality)

Run all commands from `MediOrbit/`:

```bash
# 1. Install dependencies
npm install && npm run install:all

# 2. Seed realistic demo records into local MongoDB
npm run seed

# 3. Development (frontend :5173 + backend :5000 together via concurrently)
npm run dev
# Or independently:
npm run client
npm run server

# 4. Production build & one-command single-server startup
npm run build
npm start          # Serves built React SPA AND /api/* from http://localhost:5000

# 5. Verification suite
npm run check-types
npm run lint
npm run test       # Server (31 tests) + Client (11 tests) = 42 tests
npm run format:check
```

---

## Production Notes & Key Fixes

- **Same-origin CORS + SPA serving:** `server/src/app.ts` allows same-origin requests matching `req.protocol + '://' + req.get('host')` so `<script crossorigin>` and `<link crossorigin>` assets load cleanly from Express while keeping strict `CORS_ORIGIN` enforcement on cross-origin `/api` calls.
- **HTTP-friendly local production CSP:** `helmet` keeps full Content-Security-Policy protection with `upgrade-insecure-requests: null` so local HTTP production testing via `npm start` works without forcing broken HTTPS asset upgrades.
- **API 404 isolation:** Unknown `/api/*` paths return JSON `404` and never fall through to `index.html`; unknown browser paths return the SPA `index.html`.
- **Docker Compose:** `docker compose --env-file .env.docker up --build -d` (via `npm run setup`) starts `mongo:7` with healthchecks and persistent volume `mediorbit_mongo_data` before launching the server.

---

## Testing Instructions & Results

Verified on **2026-12-31**:

| Check                                                      | Result                                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `npm run check-types` (`server` + `client`)                | **Exit `0`**                                                                    |
| `npm run lint` (`server` + `client`)                       | **Exit `0`** (0 errors, 0 warnings)                                             |
| `npm run test` — **Server** (`vitest run`)                 | **9/9 files, 31/31 tests passed** (`28.19 s`)                                   |
| `npm run test` — **Client** (`vitest run`)                 | **4/4 files, 11/11 tests passed** (`9.77 s`)                                    |
| Live Vite `/api/health` proxy                              | **`200`** `{ success: true, data: { status: "ok", database: "connected" } }`    |
| Production `npm start` (`/` & `/patient` & `/api/missing`) | `/` **`200`**, `/patient` **`200`** (SPA), `/api/does-not-exist` **`404`** JSON |
| All 3 live dashboard APIs (seeded local MongoDB)           | Patient **`true`**, Doctor **`true`**, Admin **`true`**                         |

**Client test suites:**

- `src/test/DashboardComponents.test.tsx` (4): `StatisticsGrid`, `StatusBadge`, `DataTable` accessible region + empty fallback, `Sidebar` role switching & logout callback, `EmptyState`
- `src/test/AppointmentSection.test.tsx` (2): filter tab callbacks, patient cancel/reschedule callbacks, doctor confirm control, empty state
- `src/test/PatientDashboard.test.tsx` (4): unauthenticated redirect to `/login`, unauthorized role redirect (`/admin` → `/patient`), API error state + Retry button, loaded data + interactive tab filtering
- `src/test/AuthForms.test.tsx` (1): client-side validation blocks invalid registration submission

---

## Performance Benchmarks (Actual Measured)

**Environment:** Windows (`win32` `10.0.26300`, `x64`), 11th Gen Intel Core i5-11400H (12 cores), `16.89 GB` RAM, Node `v24.15.0`, npm `12.0.1`, local MongoDB `127.0.0.1:27017`.

| Metric                                                     |             Measured Time | Notes                                                                             |
| ---------------------------------------------------------- | ------------------------: | --------------------------------------------------------------------------------- |
| Frontend dev startup (`vite`)                              |   **1.10 s** (`1,098 ms`) | Vite ready log: `937 ms` (`http://localhost:5173/`)                               |
| Backend startup (independent `node server/dist/server.js`) |   **1.98 s** (`1,978 ms`) | Express + MongoDB connect log: `45.6 ms`                                          |
| Combined dev startup (`npm run dev` via `concurrently`)    |   **6.92 s** (`6,916 ms`) | Phase 3 dual HTTP `200` verification (`client`: `6,629 ms`, `server`: `6,916 ms`) |
| Frontend production build (`tsc -b && vite build`)         |   **9.53 s** (`9,530 ms`) | Vite bundle: `4.87 s`; JS `408.83 kB` (gzip `126.32 kB`), CSS `43.65 kB`          |
| Backend production build (`tsc -p tsconfig.json`)          |   **3.81 s** (`3,814 ms`) | Compiled cleanly to `server/dist/`                                                |
| Total production build (`npm run build`)                   | **13.35 s** (`13,345 ms`) | Client + server sequential                                                        |
| Production server startup (`npm start`, SPA + `/api`)      |   **3.65 s** (`3,645 ms`) | Express + MongoDB internal log: `43.2 ms`                                         |

_(Method: PowerShell `System.Diagnostics.Stopwatch` wrapping process/build commands and polling HTTP endpoints until first `200`. Prior DB/schema/query micro-benchmarks remain reproducible via `npm --prefix server run benchmark`.)_

---

## Screenshots

Local captures generated during verification _(excluded from Git via `.gitignore`)_:

- `docs/screenshots/01-frontend-foundation.png` — Initial foundation screen
- `docs/screenshots/02-backend-health-api.png` — Live `/api/health` capture
- `docs/screenshots/03-login-portal.png` — Production Login portal (`1440×900`, `305,431` bytes, served by Express)

---

## GitHub Actions CI

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs on every `push` and `pull_request` to `main`:

- **`server` job (`mongo:7` service):** `npm ci` → `typecheck` → `lint` → `build` → `npm test`
- **`client` job:** `npm ci` → `typecheck` → `lint` → `npm test` → `build`

---

## Design Decisions & Trade-offs

- **Context API only for auth, props/callbacks everywhere else:** Keeps data flow easy to reason about and test without Redux boilerplate.
- **Native `<dialog>` modals & semantic sticky `DataTable`:** Better keyboard/screen-reader accessibility with zero external UI component library overhead.
- **Single-server Express SPA deployment:** Simplifies local production execution (`npm run build && npm start`) to one command and avoids cross-origin config in production.
- **Known follow-ups:** Add rate limiting on `/api/auth/*`, review 3 transitive `server` `npm audit` advisories, execute live `docker compose up --build` once Docker Desktop engine is started, and add E2E Playwright specs.
