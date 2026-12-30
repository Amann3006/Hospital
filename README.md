# MediOrbit

> Intelligent Hospital Care & Appointment Platform — Sibling MERN Monorepo & Modular Express API

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-5eead4?style=flat-square&labelColor=0a1124)](#github-actions-ci)
[![Tests: 18 Passed](<https://img.shields.io/badge/tests-18%20passed%20(5%20suites)-6ee7b7?style=flat-square&labelColor=0a1124>)](#testing-instructions--results)
[![Client: React 19 + Vite 6 + TS](https://img.shields.io/badge/client-React%2019%20%7C%20Vite%206%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#technology-stack)
[![Server: Express 4 + Mongoose 8 + TS](https://img.shields.io/badge/server-Express%204%20%7C%20Mongoose%208%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#technology-stack)

---

## Project Overview

**MediOrbit** is a modular hospital appointment booking platform with separate `client/` and `server/` applications. **Day 9** implements the production-oriented **Express.js backend architecture**:

- Modular separation across `config/`, `routes/`, `controllers/`, `services/`, `models/`, `validators/`, `middleware/`, and `utils/`.
- REST APIs for **health**, **authentication** (register, login, profile), **doctors** (list/filter, details, slot availability), **patients** (profile & appointment history), and **appointments** (book, view, reschedule/update, cancel).
- Reusable **Zod validation middleware** across `body`, `params`, and `query`.
- **Custom `AppError` hierarchy** and **centralized error-handling middleware** (consistent JSON envelope, no stack leaks in production).
- **High-resolution request timing middleware** (`X-Request-Id` and `X-Response-Time-Ms`).
- **Concurrency-safe double-booking prevention** via Mongoose partial unique compound indexing.
- **Automated Vitest + Supertest API test suite** (`18/18` passing against isolated `mongodb-memory-server`) and **GitHub Actions CI**.
- **Measured real startup, middleware, validation, error-handling, and API latency benchmarks.**

---

## Technology Stack

**Frontend (`client/`)**

- React 19, Vite 6, TypeScript 5.7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, Axios, Lucide React

**Backend (`server/`)**

- Node.js (ESM, `NodeNext`), Express 4, TypeScript 5.7
- MongoDB & Mongoose 8
- Zod 3 (startup env & request validation)
- JWT (`jsonwebtoken`) & `bcrypt` 6
- `helmet`, `cors`, `dotenv`, `tsx`

**Testing, Quality & CI**

- Vitest 5, Supertest, `mongodb-memory-server` 12
- ESLint 9 + `typescript-eslint`, Prettier
- `concurrently` (root dual runner)
- GitHub Actions (`.github/workflows/ci.yml`)

---

## Backend Architecture & Folder Structure

```text
MediOrbit/
├── .github/workflows/
│   └── ci.yml                       # Automated typecheck, lint, build & API tests
├── client/                          # React + Vite + TypeScript frontend (untouched & verified)
├── server/                          # Modular Express + TypeScript backend
│   ├── scripts/
│   │   └── benchmark.ts             # Real startup & endpoint latency benchmark script
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts               # dotenv + fail-fast Zod startup validation
│   │   │   └── db.ts                # Mongoose connect/disconnect/status + listeners
│   │   ├── utils/
│   │   │   ├── AppError.ts          # AppError + 400/401/403/404/409 subclasses
│   │   │   ├── asyncHandler.ts      # Forwards rejected async errors to next()
│   │   │   ├── response.ts          # Standard success/error JSON envelope types
│   │   │   └── token.ts             # JWT sign & verify helpers
│   │   ├── middleware/
│   │   │   ├── requestTimer.ts      # Sets X-Request-Id & X-Response-Time-Ms headers
│   │   │   ├── validate.ts          # Reusable Zod validator (params, query, body)
│   │   │   ├── auth.ts              # Bearer JWT auth & role authorization (RBAC)
│   │   │   ├── notFound.ts          # 404 forwarding middleware
│   │   │   └── errorHandler.ts      # Global error normalizer (no prod stack leak)
│   │   ├── models/
│   │   │   ├── user.model.ts        # password select:false & stripped in toJSON
│   │   │   ├── doctor.model.ts      # schedule, slots, department & text index
│   │   │   └── appointment.model.ts # partial unique index preventing double-bookings
│   │   ├── validators/
│   │   │   ├── common.validator.ts  # ObjectId, email, password, ISO date, slot, phone
│   │   │   ├── auth.validator.ts
│   │   │   ├── doctor.validator.ts
│   │   │   ├── patient.validator.ts
│   │   │   └── appointment.validator.ts
│   │   ├── services/                # Pure business logic & scheduling rules
│   │   │   ├── auth.service.ts
│   │   │   ├── doctor.service.ts
│   │   │   ├── patient.service.ts
│   │   │   └── appointment.service.ts
│   │   ├── controllers/             # Thin HTTP layer (parse req, call service, send JSON)
│   │   │   ├── auth.controller.ts
│   │   │   ├── doctor.controller.ts
│   │   │   ├── patient.controller.ts
│   │   │   └── appointment.controller.ts
│   │   ├── routes/                  # Express sub-routers aggregated at /api
│   │   │   ├── index.ts
│   │   │   ├── health.routes.ts
│   │   │   ├── auth.routes.ts
│   │   │   ├── doctor.routes.ts
│   │   │   ├── patient.routes.ts
│   │   │   └── appointment.routes.ts
│   │   ├── app.ts                   # Express pipeline (exportable without .listen())
│   │   └── server.ts                # DB bootstrap, startup timer, graceful shutdown
│   ├── tests/
│   │   ├── setup.ts                 # mongodb-memory-server lifecycle & index sync
│   │   ├── health-and-errors.test.ts
│   │   ├── auth.test.ts
│   │   ├── doctors.test.ts
│   │   ├── patients.test.ts
│   │   └── appointments.test.ts
│   ├── .env.example                 # Safe configuration template (no real secrets)
│   ├── eslint.config.js
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
├── .gitignore                       # Ignores node_modules, dist, .env, docs/
├── .prettierrc.json
├── package.json                     # Root concurrently runner & format scripts
└── README.md
```

### Request Flow

```text
Request → helmet → cors (allow-list) → requestTimer → express.json (limit)
        → /api sub-router → authenticate / authorize → validate (Zod)
        → controller (asyncHandler) → service → Mongoose model → MongoDB
        → standard JSON response  |  OR  notFound → errorHandler
```

---

## Environment Variable Setup

Copy `server/.env.example` to `server/.env` and replace placeholder secrets:

```bash
cp server/.env.example server/.env
# Generate a strong random JWT secret:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| Variable             | Example                               | Validation Rule (`src/config/env.ts`)                      |
| -------------------- | ------------------------------------- | ---------------------------------------------------------- |
| `NODE_ENV`           | `development`                         | `development`, `test`, or `production`                     |
| `PORT`               | `5000`                                | Integer `1–65535`                                          |
| `MONGODB_URI`        | `mongodb://127.0.0.1:27017/mediorbit` | Required; must start with `mongodb://` or `mongodb+srv://` |
| `JWT_SECRET`         | _(random 64-hex string)_              | Minimum 32 chars; placeholder rejected                     |
| `JWT_EXPIRES_IN`     | `7d`                                  | Format `\d+(s\|m\|h\|d)`                                   |
| `CORS_ORIGIN`        | `http://localhost:5173`               | Comma-separated origins; `*` rejected in `production`      |
| `BCRYPT_SALT_ROUNDS` | `10`                                  | Integer `4–14`                                             |
| `JSON_BODY_LIMIT`    | `100kb`                               | Format `\d+(b\|kb\|mb)`                                    |

> `server/.env` is excluded by `.gitignore`. Secret values are never logged when validation fails.

---

## API Endpoints & Example Requests/Responses

Base URL: `/api`

| Module       | Method  | Path                                                  | Auth                   | Purpose                                                                                          |
| ------------ | ------- | ----------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------ |
| Health       | `GET`   | `/api/health`                                         | Public                 | Server & DB status + uptime                                                                      |
| Auth         | `POST`  | `/api/auth/register`                                  | Public                 | Register patient (returns user + JWT)                                                            |
| Auth         | `POST`  | `/api/auth/login`                                     | Public                 | Authenticate user (returns user + JWT)                                                           |
| Auth         | `GET`   | `/api/auth/me`                                        | Bearer JWT             | Return authenticated user profile                                                                |
| Doctors      | `GET`   | `/api/doctors`                                        | Public                 | List/filter doctors (`search`, `department`, `specialization`, `availableDate`, `onlyAvailable`) |
| Doctors      | `GET`   | `/api/doctors/:doctorId`                              | Public                 | View single doctor details                                                                       |
| Doctors      | `GET`   | `/api/doctors/:doctorId/availability?date=YYYY-MM-DD` | Public                 | Available & booked slots for a date                                                              |
| Patients     | `GET`   | `/api/patients/me`                                    | Bearer JWT             | Authenticated patient profile                                                                    |
| Patients     | `GET`   | `/api/patients/:patientId/appointments`               | Owner / Admin          | Fetch patient appointments (optional `?status=`)                                                 |
| Appointments | `POST`  | `/api/appointments`                                   | Bearer JWT             | Book an appointment slot                                                                         |
| Appointments | `GET`   | `/api/appointments/:appointmentId`                    | Owner / Doctor / Admin | View single appointment                                                                          |
| Appointments | `PATCH` | `/api/appointments/:appointmentId`                    | Owner / Doctor / Admin | Reschedule/update notes/reason/status                                                            |
| Appointments | `PATCH` | `/api/appointments/:appointmentId/cancel`             | Owner / Doctor / Admin | Cancel appointment (frees the slot)                                                              |

### Example: Register (`POST /api/auth/register`)

Request:

```json
{
  "name": "Aarav Mehta",
  "email": "aarav@example.com",
  "password": "Password123",
  "phone": "+91 9876543210",
  "dateOfBirth": "1995-04-12"
}
```

Response (`201 Created`):

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "67725c...",
      "name": "Aarav Mehta",
      "email": "aarav@example.com",
      "role": "patient",
      "phone": "+91 9876543210",
      "dateOfBirth": "1995-04-12",
      "createdAt": "2026-12-30T07:00:00.000Z"
    },
    "token": "<jwt>"
  }
}
```

### Example: Book Appointment (`POST /api/appointments`)

Header: `Authorization: Bearer <jwt>`

Request:

```json
{
  "doctorId": "67725d...",
  "appointmentDate": "2027-01-04",
  "timeSlot": "09:00",
  "reason": "Annual cardiac checkup"
}
```

Response (`201 Created`):

```json
{
  "success": true,
  "message": "Appointment booked successfully",
  "data": {
    "appointment": {
      "_id": "67725e...",
      "patient": "67725c...",
      "doctor": {
        "_id": "67725d...",
        "name": "Dr. Priya Sharma",
        "specialization": "Cardiology",
        "department": "Cardiology",
        "consultationFee": 1400
      },
      "department": "Cardiology",
      "appointmentDate": "2027-01-04",
      "timeSlot": "09:00",
      "reason": "Annual cardiac checkup",
      "status": "scheduled"
    }
  }
}
```

### Example: Validation Error (`400 Bad Request`)

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      { "location": "body", "field": "email", "message": "Invalid email address" },
      {
        "location": "body",
        "field": "password",
        "message": "Password must be at least 8 characters long"
      }
    ],
    "requestId": "5d2d8e58-..."
  }
}
```

---

## Validation & Error-Handling Strategy

1. **Reusable `validate({ params, query, body })` middleware** parses all request parts with Zod, aggregates every field issue across `params`/`query`/`body`, replaces inputs with sanitized/transformed values (e.g., lowercased emails), and forwards a `ValidationError` (`400`).
2. **Strict schemas (`.strict()`)** reject unknown properties — preventing mass-assignment attacks such as sending `"role": "admin"` to `/api/auth/register`.
3. **Custom `AppError` hierarchy:** `BadRequestError` (`400`), `ValidationError` (`400`), `UnauthorizedError` (`401`), `ForbiddenError` (`403`), `NotFoundError` (`404`), `ConflictError` (`409`).
4. **Centralized `errorHandler`** normalizes `AppError`, `ZodError`, malformed JSON `SyntaxError` (`400`), Mongoose `CastError` (`400`), Mongoose `ValidationError` (`400`), MongoDB duplicate key `E11000` (`409`), JWT expiration/tampering (`401`), CORS blocks (`403`), and unexpected errors (`500`). Stack traces are **never** returned when `NODE_ENV=production` or `test`.

---

## Design Decisions & Reasoning

| Decision                                                            | Why                                                                                                                              |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Split `app.ts` and `server.ts`**                                  | Supertest imports Express directly without binding a port.                                                                       |
| **Partial unique index on `{ doctor, appointmentDate, timeSlot }`** | Guarantees race-free double-booking prevention inside MongoDB while automatically freeing slots when status becomes `cancelled`. |
| **Password `select: false` + `toJSON` transform**                   | Prevents password hashes from accidentally leaking in queries or JSON responses.                                                 |
| **`parseEnv()` exported separately**                                | Startup validation runs at boot and is directly unit-testable without global side effects.                                       |
| **`requestTimer` via `process.hrtime.bigint()`**                    | Sub-millisecond server processing time exposed safely via `X-Response-Time-Ms`.                                                  |
| **`mongodb-memory-server` for tests**                               | Zero external DB required locally or in GitHub Actions; real MongoDB indexes & queries still exercised.                          |

---

## Testing Instructions & Results

```bash
# Run from MediOrbit/
npm --prefix server run typecheck
npm --prefix server run lint
npm --prefix server run build
npm --prefix server test

# Verify frontend remains healthy
npm --prefix client run typecheck
npm --prefix client run build
```

### Actual Verification Results (2026-12-30)

| Check                             | Result                                                             |
| --------------------------------- | ------------------------------------------------------------------ |
| `server` TypeScript typecheck     | Exit `0`                                                           |
| `server` ESLint (`src` + `tests`) | Exit `0` (0 errors, 0 warnings)                                    |
| `server` build (`tsc`)            | Exit `0`                                                           |
| `server` API tests (`vitest run`) | **5/5 files passed, 18/18 tests passed** (`19.46 s`)               |
| `client` typecheck & Vite build   | Exit `0` (`dist/assets/index-*.js` `227.38 kB`, built in `4.12 s`) |

**Test suite breakdown:**

- `tests/health-and-errors.test.ts` — 6 passed (`826 ms`): health payload & timing headers, 404 envelope, malformed JSON `400`, disallowed CORS `403`, safe `500` error masking, `parseEnv` rejection
- `tests/auth.test.ts` — 5 passed (`909 ms`): register + bcrypt + JWT, duplicate email `409`, missing/weak/extra `role` validation `400`, login/wrong password `401`, protected `/me`
- `tests/doctors.test.ts` — 3 passed (`906 ms`): default available filter + department filter, valid/invalid ID `400` / missing `404`, invalid calendar date `400` & availability slots
- `tests/patients.test.ts` — 1 passed (`807 ms`): own appointments `200`, unauthenticated `401`, cross-patient access `403`, bad ID `400`
- `tests/appointments.test.ts` — 3 passed (`1000 ms`): booking `201`, duplicate slot `409`, cancel frees slot & rebooking succeeds, past date `400`, off-day `409`, invalid slot `400`, concurrent race (`[201, 409]`), reschedule `200`, patient status escalation `403`

---

## Performance Measurements (Actual)

Run `npm --prefix server run benchmark` (`NODE_ENV=production`, `bcrypt` cost=10, local in-memory MongoDB `8.3.16`).

**Machine:** Windows (`win32` `10.0.26300`, `x64`), 11th Gen Intel Core i5-11400H (12 cores), `16.89 GB` RAM, Node `v24.15.0`, npm `12.0.1`.

- **Server startup time** (DB connect + app import + index sync + listen): **`966.3 ms`**
- **Single-shot `POST /api/auth/register` (`bcrypt` cost=10):** `187.05 ms` client wall time / `137.28 ms` server middleware (`X-Response-Time-Ms`)
- **Single-shot `POST /api/appointments`:** `35.96 ms` client wall time / `32.82 ms` server middleware (`X-Response-Time-Ms`)

| Endpoint                                         | Samples | Avg Wall (ms) | Min (ms) | Max (ms) | Avg Middleware `X-Response-Time-Ms` |
| ------------------------------------------------ | ------: | ------------: | -------: | -------: | ----------------------------------: |
| `GET /api/health`                                |      20 |      **1.73** |     0.86 |     4.48 |                            **0.21** |
| `GET /api/doctors`                               |      20 |      **4.89** |     3.68 |     6.53 |                            **3.48** |
| `GET /api/doctors/:id`                           |      20 |      **3.20** |     2.15 |     4.89 |                            **2.06** |
| `GET /api/patients/:id/appointments` (auth)      |      20 |      **7.84** |     5.90 |    13.43 |                            **6.62** |
| `POST /api/auth/login` (`bcrypt` cost=10)        |      10 |     **89.07** |    85.89 |    93.09 |                           **87.40** |
| `POST /api/auth/register` (Zod `400` validation) |      20 |      **1.65** |     1.08 |     3.44 |                            **0.52** |
| `GET /api/unknown` (`404` global error handler)  |      20 |      **0.93** |     0.75 |     1.21 |                            **0.16** |

> **Key observations:** Validation + error-handling overhead on an invalid registration payload is ~`0.31 ms` above `/api/health` (`0.52 ms` vs. `0.21 ms` middleware time). `bcrypt` password verification dominates `/api/auth/login` (`87.40 ms`), which is intentional CPU-hard brute-force protection.

---

## GitHub Actions CI

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs on every `push` and `pull_request` to `main`:

- **`server` job:** `npm ci` → `typecheck` → `lint` → `build` → `npm test`
- **`client` job:** `npm ci` → `typecheck` → `build`

---

## Running Locally

```bash
# Run both frontend (:5173) and backend (:5000) together
npm run dev

# Or independently
npm run client
npm run server
```

_(Note: starting the standalone server via `npm run server` requires a reachable MongoDB instance configured in `server/.env` via `MONGODB_URI`.)_

---

## Known Limitations & Future Improvements

- **Admin & Doctor management APIs** (creating/updating doctors, departments, and dashboard aggregations) are planned for the next phase.
- **Database seeding CLI** for realistic local doctors/patients is not yet wired into `package.json`.
- **Rate limiting** (`express-rate-limit`) on `/api/auth/*` should be added before public production deployment.
- **Refresh tokens / token revocation** and **email/SMS booking notifications** are future enhancements.
- **Server `npm audit`** currently reports 3 advisories (1 high, 2 critical) in transitive dependencies to review before production release.
- **Frontend integration:** Connecting React Patient Portal, Doctor Workspace, and Admin Dashboard to these live APIs comes next (Vite `/api` proxy wiring).
- Local PDF documentation (`docs/`) remains excluded from Git via `.gitignore`.
