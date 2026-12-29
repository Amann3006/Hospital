# MediOrbit

> Intelligent Hospital Care & Appointment Platform

[![Status: Day 9 Foundation](https://img.shields.io/badge/status-Phase%203%20%2F%207%20Complete-5eead4?style=flat-square&labelColor=0a1124)](#project-status)
[![Frontend: React + Vite + TS](https://img.shields.io/badge/client-React%2019%20%7C%20Vite%206%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#technology-stack)
[![Backend: Express + TS + MongoDB](https://img.shields.io/badge/server-Express%204%20%7C%20Mongoose%208%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#technology-stack)

---

## Project Overview

**MediOrbit** is a production-minded MERN stack hospital appointment and care-journey platform designed with a distinctive midnight-navy and soft-mint visual identity. Rather than a generic template, it separates patient discovery/booking, doctor scheduling operations, and hospital administration into three purposeful workspaces backed by a layered TypeScript API.

Currently, the repository is in **Day 9 Monorepo Initialization (Phase 3 of 7 complete)**: the sibling `client/` and `server/` apps are scaffolded, installed, type-checked, built, and verified to start together with `concurrently`.

---

## Product Vision

Make hospital appointment scheduling calm, transparent, and reliable:

- **Patients** understand doctor availability, book safely without double-bookings, and follow their full care timeline.
- **Doctors** run their day from a focused schedule workspace with clear status transitions and slot controls.
- **Administrators** monitor hospital throughput, departments, clinicians, and appointment health in one dashboard.

---

## Features

### Planned Role-Based Experiences

| Experience           | Planned Capabilities                                                                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Patient Portal**   | Overview Dashboard, Find a Doctor (search/filter + availability calendar), Multi-step Appointment Booking, My Appointments (upcoming/completed/cancelled + reschedule), Care Timeline |
| **Doctor Workspace** | Today's schedule, patient appointment list, appointment status updates, available time-slot management, daily consultation overview                                                   |
| **Admin Dashboard**  | Total patients, total doctors, appointment statistics, department overview, doctor management, appointment monitoring                                                                 |

### Implemented in Current Foundation (Phases 1–3)

- Sibling monorepo layout (`client/`, `server/`, root `package.json`)
- Shared formatting configuration (`.prettierrc.json`) and root `.gitignore`
- Midnight-navy & soft-mint Tailwind v4 design tokens (`client/src/styles/index.css`)
- Modular Express + TypeScript backend scaffold (`app.ts` separated from `server.ts`)
- Live health-check endpoint: `GET /api/health`
- Root `concurrently` orchestration (`npm run dev`, `npm run client`, `npm run server`)
- Full TypeScript type-checking and production builds verified on both sides
- Styled PDF documentation with real captured screenshots (`docs/MediOrbit-Documentation.pdf`)

---

## Technology Stack

**Frontend (`client/`)**

- React 19, Vite 6, TypeScript 5.7
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router v7
- Axios
- Lucide React icons

**Backend (`server/`)**

- Node.js (ESM, `NodeNext` module resolution), Express 4, TypeScript 5.7
- MongoDB & Mongoose 8
- Zod request & config validation
- JSON Web Tokens (`jsonwebtoken`) & `bcrypt`
- Security & ops: `helmet`, `cors`, `dotenv`
- Development reload: `tsx watch`

**Monorepo & Quality Tooling**

- `concurrently` (parallel dev runner)
- Prettier (shared code formatting)
- _Phase 5 (planned):_ ESLint, Vitest, React Testing Library, Supertest, GitHub Actions CI

---

## Architecture Explanation

MediOrbit uses a **sibling monorepo** with strictly separated frontend and backend packages and a **layered backend** (`routes → validators → middleware → controllers → services → models`).

- **`app.ts` vs. `server.ts`:** Express app assembly is exported from `server/src/app.ts` without calling `.listen()`, allowing Supertest to test routes without binding a TCP port.
- **No leaked server code:** `client/` and `server/` each own their `package.json`, `tsconfig.json`, and `node_modules`, preventing backend packages from ever entering the browser bundle.
- **Independent deployment:** Either side can be built, tested, and deployed separately.

See local `docs/MediOrbit-Documentation.pdf` _(excluded from Git)_ for architecture diagrams, live screenshots, concurrency strategy, and portal architecture details.

---

## Folder Structure

```text
MediOrbit/
├── client/                        # React + Vite + TypeScript frontend
│   ├── src/
│   │   ├── app/                   # App shell (App.tsx), routing, providers
│   │   ├── components/            # Reusable design-system primitives (planned)
│   │   ├── features/              # Feature modules (planned)
│   │   ├── layouts/               # Role-specific layouts (planned)
│   │   ├── lib/                   # Axios client & helpers (planned in Phase 4)
│   │   ├── styles/                # Tailwind v4 entry & design tokens
│   │   ├── test/                  # Vitest + RTL setup (planned in Phase 5)
│   │   ├── types/                 # Shared frontend types (planned)
│   │   ├── main.tsx               # React DOM entry point
│   │   └── vite-env.d.ts          # Vite client type declarations
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── server/                        # Node.js + Express + TypeScript backend
│   ├── src/
│   │   ├── config/                # Env validation (Zod) & DB connection (Phase 4+)
│   │   ├── controllers/           # HTTP request/response handlers (planned)
│   │   ├── middleware/            # Auth, RBAC, validation, error handler (planned)
│   │   ├── models/                # Mongoose schemas & indexes (planned)
│   │   ├── routes/                # Express routers (planned)
│   │   ├── services/              # Business logic & scheduling rules (planned)
│   │   ├── utils/                 # Shared errors & helpers (planned)
│   │   ├── validators/            # Zod request schemas (planned)
│   │   ├── app.ts                 # Express app definition (exportable for tests)
│   │   └── server.ts              # Server bootstrap & graceful shutdown
│   ├── tests/                     # Vitest + Supertest API tests (Phase 5+)
│   ├── package.json
│   └── tsconfig.json
├── .gitignore
├── .prettierrc.json
├── package.json                   # Root scripts & concurrently config
└── README.md
```

---

## Installation Instructions

### Prerequisites

- **Node.js** `>= 20.0.0` (verified on `v24.15.0`)
- **npm** `>= 10.0.0` (verified on `12.0.1`)
- **MongoDB** (local service or Atlas URI — required once database models are wired)

### Install Dependencies

From the `MediOrbit/` root directory:

```bash
# 1. Install root tooling (concurrently, prettier)
npm install

# 2. Install frontend and backend dependencies independently
npm run install:client
npm run install:server

# Or install both sequentially
npm run install:all
```

> **Note (npm 12):** npm 12 blocks package lifecycle scripts by default (`esbuild` on client, `bcrypt` and `esbuild` on server). Vite and `tsx` already run via prebuilt optional binaries. Verify `bcrypt` runtime before enabling authentication.

---

## Environment Variable Configuration

> **Status:** `.env.example` files and Zod startup validation will be added in **Phase 4**.

### Backend (`server/.env`) — _Never commit real values_

| Variable         | Example                               | Purpose                                            |
| ---------------- | ------------------------------------- | -------------------------------------------------- |
| `NODE_ENV`       | `development`                         | Runtime mode (`development`, `test`, `production`) |
| `PORT`           | `5000`                                | HTTP port bound by Express                         |
| `MONGODB_URI`    | `mongodb://127.0.0.1:27017/mediorbit` | MongoDB connection string                          |
| `JWT_SECRET`     | _(strong random secret)_              | Signing key for JWT access tokens                  |
| `JWT_EXPIRES_IN` | `7d`                                  | Token expiration window                            |
| `CORS_ORIGIN`    | `http://localhost:5173`               | Allowed frontend origin(s)                         |

### Frontend (`client/.env`) — _No secrets allowed_

| Variable            | Example                 | Purpose                                       |
| ------------------- | ----------------------- | --------------------------------------------- |
| `VITE_API_BASE_URL` | `/api`                  | Base URL used by Axios (exposed to browser)   |
| `VITE_PROXY_TARGET` | `http://localhost:5000` | Dev-only Vite proxy target (Node config only) |

---

## Running the Applications

Run all commands from `MediOrbit/`:

### Run Independently

```bash
# Frontend only (http://localhost:5173)
npm run client

# Backend only (http://localhost:5000)
npm run server
```

### Run Both Together (`concurrently`)

```bash
# Starts both client and server with color-coded logs ([CLIENT], [SERVER])
npm run dev
```

Root `dev` script uses:

```text
concurrently --names "CLIENT,SERVER" --prefix-colors "cyan,green" --kill-others-on-fail "npm run client" "npm run server"
```

### Type-Check & Build

```bash
# Frontend
npm --prefix client run typecheck
npm --prefix client run build

# Backend
npm --prefix server run typecheck
npm --prefix server run build

# Formatting
npm run format:check
```

---

## API Proxy Explanation

> **Status:** Wiring `server.proxy` inside `client/vite.config.ts` and demonstrating a live frontend → backend request happens in **Phase 4**.

In development, the frontend calls relative `/api/...` paths through Axios. Vite's dev server intercepts `/api` requests and forwards them server-side to the Express backend (`http://localhost:5000`). This keeps the browser on a single origin (`http://localhost:5173`), avoids CORS preflight friction during development, and prevents hardcoded backend URLs in React components. In production, a reverse proxy or `VITE_API_BASE_URL` handles routing because Vite's dev proxy does not run on built static assets.

---

## Testing Instructions

> **Status:** Vitest, React Testing Library, Supertest, ESLint, and GitHub Actions CI will be configured in **Phase 5**.

Currently available checks:

```bash
npm --prefix client run typecheck
npm --prefix client run build
npm --prefix server run typecheck
npm --prefix server run build
```

See local `docs/MediOrbit-Documentation.pdf` _(excluded from Git)_ for planned API contracts and status code conventions.

---

## Design Decisions & Trade-offs

| Decision                                                           | Benefit                                                                             | Trade-off                                                                   |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **Sibling monorepo** (`client/` + `server/` + root `package.json`) | Independent installs, builds, tests, and deployments; zero accidental cross-imports | Two separate `node_modules` directories and slightly duplicated dev tooling |
| **TypeScript `NodeNext` ESM on server**                            | Aligns backend with modern Node 24 & Vite/Vitest ESM ecosystem                      | Requires `.js` extensions on relative TS imports                            |
| **Split `app.ts` / `server.ts`**                                   | Supertest imports Express directly without binding a port                           | One extra tiny entry file                                                   |
| **Zod on server boundaries**                                       | Runtime validation + static TypeScript inference from a single schema               | Small schema definition overhead per route                                  |
| **Tailwind CSS v4 `@theme` tokens**                                | Consistent midnight-navy & soft-mint palette with zero legacy config file           | Requires Tailwind v4 Vite plugin                                            |

---

## Performance Measurements

> **Note:** Formal cold-start benchmarks for all 6 Day 9 metrics (including independent frontend and backend startup times) will be collected in **Phase 6** once Phases 4 and 5 dependencies are finalized. The table below records **only measurements actually captured so far** — no estimates or fabricated values.

### Environment

| Spec    | Value                                                             |
| ------- | ----------------------------------------------------------------- |
| OS      | Windows (`win32` `10.0.26300`, `x64`)                             |
| CPU     | 11th Gen Intel(R) Core(TM) i5-11400H @ 2.70GHz (12 logical cores) |
| RAM     | `16.89 GB`                                                        |
| Node.js | `v24.15.0`                                                        |
| npm     | `12.0.1`                                                          |

### Actual Measurements Collected (Phases 2–3, Preliminary)

| #   | Metric                                            | Measured Time                            | Notes                                                                                                                               |
| --- | ------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Install frontend dependencies (initial `client/`) | **14.97 s** (`14,973 ms`)                | 115 packages, 0 vulnerabilities; follow-up `@types/node` install added 2 packages in ~`2 s`                                         |
| 2   | Install backend dependencies (initial `server/`)  | **10.77 s** (`10,771 ms`)                | 134 packages, 3 npm audit advisories (1 high, 2 critical — to review)                                                               |
| 3   | Start frontend independently (`npm run client`)   | _Not yet measured_                       | Scheduled for **Phase 6**                                                                                                           |
| 4   | Start backend independently (`npm run server`)    | _Not yet measured_                       | Scheduled for **Phase 6**                                                                                                           |
| 5   | Start both via `concurrently` (`npm run dev`)     | **6.92 s** (`6,916 ms`) to both HTTP 200 | Preliminary Phase 3 check: client HTTP 200 at `6,629 ms` (Vite log: `ready in 893 ms`), server `/api/health` HTTP 200 at `6,916 ms` |
| 6   | Total project initialization time                 | _Not yet measured_                       | Will be computed in **Phase 6** after final Phase 4–5 tooling is installed                                                          |
| —   | Root install (`prettier` initial)                 | **2.06 s** (`2,063 ms`)                  | 1 package, 0 vulnerabilities                                                                                                        |
| —   | Root install (`concurrently` added)               | **~6 s**                                 | Reported by npm (`added 25 packages in 6s`), 0 vulnerabilities                                                                      |
| —   | Frontend production build (`vite build`)          | **2.95 s**                               | `dist/assets/index-*.js` `227.38 kB`, CSS `12.40 kB`                                                                                |

### How Measurements Were Collected

- **Install times:** Wrapped `npm --prefix <dir> install` in PowerShell `[System.Diagnostics.Stopwatch]::StartNew()` / `Stop()` and logged `$sw.ElapsedMilliseconds`.
- **Concurrent startup:** Spawned `npm.cmd --prefix MediOrbit run dev`, polled `http://localhost:5173/` and `http://localhost:5000/api/health` every `250 ms` using `Invoke-WebRequest`, and recorded stopwatch elapsed milliseconds on the first HTTP `200` from each endpoint.

---

## Project Status

| Phase   | Description                                                             | Status  |
| ------- | ----------------------------------------------------------------------- | ------- |
| Phase 1 | Requirements analysis & architecture blueprint                          | Done    |
| Phase 2 | Root directory, sibling `client/` & `server/`, package configs & builds | Done    |
| Phase 3 | Configure `concurrently` & verify dual startup                          | Done    |
| Phase 4 | `.env.example`, Zod env validation, Vite `/api` proxy & live probe      | Pending |
| Phase 5 | Vitest, RTL, Supertest, ESLint, GitHub Actions CI                       | Pending |
| Phase 6 | Final formal benchmarks (all 6 metrics) & README completion             | Pending |
| Phase 7 | Final architecture walkthrough & verification checklist                 | Pending |

---

## Documentation

Local documentation (`docs/MediOrbit-Documentation.pdf` and `docs/screenshots/`) is intentionally excluded from Git via `.gitignore`.

---

## Future Improvements

- Complete Phase 4–7 Day 9 foundation (proxy, env validation, tests, CI, final benchmarks)
- Resolve the 3 backend `npm audit` advisories and verify `bcrypt` native binary under npm 12 `allowScripts`
- Implement MongoDB models, indexes, and transactional/atomic appointment booking
- Build the Patient Portal, Doctor Workspace, and Admin Dashboard with realistic mock data wired to live APIs
- Add email/SMS appointment reminders, telemedicine links, and role-based audit logs
