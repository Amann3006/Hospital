# MediOrbit

> Intelligent Hospital Care & Appointment Platform — Modular MERN Monorepo, Express API & Mongoose Schema Architecture

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions%20%2B%20MongoDB%207-5eead4?style=flat-square&labelColor=0a1124)](#github-actions-ci)
[![Tests: 31 Passed](<https://img.shields.io/badge/tests-31%20passed%20(9%20suites)-6ee7b7?style=flat-square&labelColor=0a1124>)](#testing-instructions--results)
[![Client: React 19 + Vite 6 + TS](https://img.shields.io/badge/client-React%2019%20%7C%20Vite%206%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#technology-stack)
[![Server: Express 4 + Mongoose 8 + TS](https://img.shields.io/badge/server-Express%204%20%7C%20Mongoose%208%20%7C%20TS-99f6e4?style=flat-square&labelColor=0a1124)](#technology-stack)

---

## Project Overview

**MediOrbit** is a modular hospital appointment booking platform with independent `client/` and `server/` applications.

- **Day 9:** Modular Express.js API (`config`, `routes`, `controllers`, `services`, `validators`, `middleware`, `utils`), JWT + `bcrypt` auth, Zod request validation, custom `AppError` hierarchy, centralized error handling, request timing middleware (`X-Response-Time-Ms`), and initial tests/CI.
- **Day 10:** Production-oriented **Mongoose schema architecture** (`User`, `Doctor`, `Patient`, `Appointment`) with strict validation, ObjectId references, derived & relationship virtuals, `populate()`, compound/partial unique indexes, **31 passing automated tests** (Day 9 API + Day 10 schema suites), **Docker Compose** one-command setup, **MongoDB 7 CI service**, and real measured DB/query/API benchmarks.

---

## Technology Stack

- **Frontend (`client/`):** React 19, Vite 6, TypeScript 5.7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, Axios, Lucide React
- **Backend (`server/`):** Node.js (ESM, `NodeNext`), Express 4, TypeScript 5.7, MongoDB & Mongoose 8, Zod 3, JWT (`jsonwebtoken`), `bcrypt` 6, `helmet`, `cors`, `dotenv`, `tsx`
- **Testing & Quality:** Vitest 5, Supertest, `mongodb-memory-server` 12, ESLint 9, Prettier
- **DevOps:** Docker (multi-stage build), Docker Compose v5, GitHub Actions CI (`mongo:7` service), `concurrently`

---

## Database Architecture & Collection Relationships

```mermaid
erDiagram
  USER ||--o| DOCTOR : "1:1 optional (userId)"
  USER ||--o| PATIENT : "1:1 required (userId)"
  USER ||--o{ APPOINTMENT : "books as patient"
  DOCTOR ||--o{ APPOINTMENT : "1:N consultations"

  USER {
    ObjectId _id PK
    string name
    string email UK
    string password "select: false"
    string role "patient | doctor | admin"
    string phone
    string dateOfBirth "YYYY-MM-DD"
  }

  DOCTOR {
    ObjectId _id PK
    ObjectId userId FK "unique sparse -> User"
    string name
    string email UK
    string specialization
    string department
    string[] qualifications
    number experienceYears "0..70"
    number consultationFee "0..100000"
    string[] availableDays "weekdays"
    string[] availableSlots "HH:mm"
    boolean isAvailable
  }

  PATIENT {
    ObjectId _id PK
    ObjectId userId FK "unique -> User"
    number age "0..130"
    string gender "enum"
    string phone
    string bloodGroup "optional enum"
    object[] medicalHistory
    object emergencyContact
  }

  APPOINTMENT {
    ObjectId _id PK
    ObjectId patient FK "-> User"
    ObjectId doctor FK "-> Doctor"
    string department
    string appointmentDate "YYYY-MM-DD"
    string timeSlot "HH:mm"
    string reason
    string notes
    string status "scheduled | confirmed | completed | cancelled"
  }
```

> **TypeScript naming note:** Models continue our Day 9 TypeScript convention (`user.model.ts`, `doctor.model.ts`, `patient.model.ts`, `appointment.model.ts`) inside `server/src/models/` rather than duplicating `.js` files.

---

## Schema Fields & Validation Rules

| Model           | File                                     | Key Fields & Constraints                                                                                                                                                                                                                                                                                                                                               |
| --------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **User**        | `server/src/models/user.model.ts`        | `name` (required, trim, 2–100), `email` (required, lowercase, trim, regex, **unique index**), `password` (required, min 8, `select: false`, removed in `toJSON`), `role` (`patient \| doctor \| admin`, default `patient`), `phone` (regex), `dateOfBirth` (real `YYYY-MM-DD` calendar check), timestamps                                                              |
| **Doctor**      | `server/src/models/doctor.model.ts`      | `userId` (`ObjectId` ref `User`, **sparse unique index**), `name`, `email` (regex, **unique index**), `specialization`, `department`, `qualifications[]`, `experienceYears` (`0–70`), `consultationFee` (`0–100000`), `bio`, `availableDays` (weekday validator), `availableSlots` (`HH:mm` regex), `isAvailable` (default `true`), timestamps                         |
| **Patient**     | `server/src/models/patient.model.ts`     | `userId` (required `ObjectId` ref `User`, **unique index** enforcing 1:1 profile), `age` (`0–130`), `gender` (`male \| female \| other \| prefer-not-to-say`), `phone` (regex), optional `bloodGroup` (`A+`..`O-`), `medicalHistory[]` (`condition`, `diagnosedYear`, `notes`, `isChronic`), optional `emergencyContact` (`name`, `relationship`, `phone`), timestamps |
| **Appointment** | `server/src/models/appointment.model.ts` | `patient` (`ObjectId` ref `User`), `doctor` (`ObjectId` ref `Doctor`), `department`, `appointmentDate` (regex + real calendar validator rejecting e.g. `2026-02-30`), `timeSlot` (`HH:mm` regex), `reason` (3–300), `notes` (max 500), `status` (`scheduled \| confirmed \| completed \| cancelled`, default `scheduled`), timestamps                                  |

> **Important:** `unique: true` is a **MongoDB unique index constraint**, not a Mongoose validator. Duplicate writes fail inside MongoDB with error code **`E11000`**, which `errorHandler.ts` maps to **`409 Conflict`**.

---

## Virtuals & `populate()` Examples

- **Reference:** Stores only a 12-byte `ObjectId` pointing to another collection (e.g., `Appointment.doctor`).
- **Populated Document:** Resolved at query time via `.populate()`, replacing the ID with fetched target fields.
- **Virtual Property:** Never persisted to MongoDB; computed dynamically or mapped as a reverse relationship (`toJSON: { virtuals: true }`).

| Model         | Virtuals                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| `User`        | `doctorProfile`, `patientProfile`, `appointments`                                                             |
| `Doctor`      | `fullName` (from populated `userId.name`, fallback `this.name`), `appointments`                               |
| `Patient`     | `fullName` (from populated `userId.name`), `appointments` (`localField: 'userId'`, `foreignField: 'patient'`) |
| `Appointment` | `formattedDate` (e.g. `Mon, Jan 4, 2027`), `dateTimeLabel` (`2027-01-04 at 09:30`), `isActive`                |

```ts
// Example: populate Patient with User name and Appointments virtual
const patient = await PatientModel.findOne({ userId })
  .populate('userId', 'name email role')
  .populate('appointments');

console.log(patient?.fullName); // derived virtual
console.log(patient?.get('appointments')); // populated reverse relation
```

---

## Indexing Strategy

| Collection    | Index                                                                                       | Purpose                                                         |
| ------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `User`        | `{ email: 1 }` (unique)                                                                     | Fast login lookup & duplicate email protection                  |
| `User`        | `{ role: 1 }`                                                                               | Filter users by role                                            |
| `Doctor`      | `{ email: 1 }` (unique), `{ userId: 1 }` (unique sparse)                                    | Prevent duplicate clinician accounts; allow unlinked seeds      |
| `Doctor`      | `{ department: 1, isAvailable: 1 }`                                                         | Compound index for primary doctor-listing query                 |
| `Doctor`      | text index on `name`, `specialization`, `department`                                        | Search support                                                  |
| `Patient`     | `{ userId: 1 }` (unique)                                                                    | Enforce 1:1 profile per User account                            |
| `Patient`     | `{ gender: 1, age: 1 }`                                                                     | Demographics & analytics filtering                              |
| `Appointment` | `{ doctor: 1, appointmentDate: 1, timeSlot: 1 }` (**unique partial**, active statuses only) | Race-free double-booking prevention; cancelled slots rebookable |
| `Appointment` | `{ patient: 1, appointmentDate: 1, status: 1 }`                                             | Fast patient appointment history & status filtering             |

---

## One-Command Docker Setup

### Prerequisites

- **Docker** & **Docker Compose** (verified CLI: Docker Compose `v5.5.0`)
- Never commit `.env.docker` (gitignored).

### Startup Instructions

```bash
# 1. Create your local Docker env file from the safe template
cp .env.docker.example .env.docker
# Edit .env.docker and replace placeholder values for MONGO_INITDB_ROOT_PASSWORD & JWT_SECRET

# 2. One-command build & start (waits for MongoDB healthcheck before starting server)
npm run setup
# Equivalent:
docker compose --env-file .env.docker up --build -d

# Inspect logs / stop containers (data persists in named volume mediorbit_mongo_data)
npm run docker:logs
npm run docker:down
```

- **`Dockerfile.server`:** Multi-stage build (`node:22-alpine`), runs as non-root `node` user, built-in `HEALTHCHECK` polling `/api/health`.
- **`docker-compose.yml`:** Runs `mongo:7` with `mongosh` ping healthcheck + named volume `mediorbit_mongo_data`; `server` waits on `condition: service_healthy`.
- **Verification status:** `docker compose -f docker-compose.yml --env-file .env.docker.example config --quiet` passed with **exit `0`**. Live container startup (`docker compose up --build`) could **not** be executed in this session because the Docker Desktop daemon (`dockerDesktopLinuxEngine`) was not running.

---

## Environment Variable Configuration

Local non-Docker dev uses `server/.env` (copied from `server/.env.example`):

| Variable             | Example                               | Rule (`src/config/env.ts`)                |
| -------------------- | ------------------------------------- | ----------------------------------------- |
| `NODE_ENV`           | `development`                         | `development \| test \| production`       |
| `PORT`               | `5000`                                | Integer `1–65535`                         |
| `MONGODB_URI`        | `mongodb://127.0.0.1:27017/mediorbit` | Required `mongodb://` or `mongodb+srv://` |
| `JWT_SECRET`         | _(random 64-hex secret)_              | Min 32 chars; placeholder rejected        |
| `JWT_EXPIRES_IN`     | `7d`                                  | Format `\d+(s\|m\|h\|d)`                  |
| `CORS_ORIGIN`        | `http://localhost:5173`               | Allow-list; `*` blocked in `production`   |
| `BCRYPT_SALT_ROUNDS` | `10`                                  | Integer `4–14`                            |
| `JSON_BODY_LIMIT`    | `100kb`                               | Format `\d+(b\|kb\|mb)`                   |

---

## API Documentation

Base prefix: `/api`

| Module       | Method  | Path                                                  | Auth               | Purpose                               |
| ------------ | ------- | ----------------------------------------------------- | ------------------ | ------------------------------------- |
| Health       | `GET`   | `/api/health`                                         | Public             | Server & DB status, uptime            |
| Auth         | `POST`  | `/api/auth/register`                                  | Public             | Register patient (returns user + JWT) |
| Auth         | `POST`  | `/api/auth/login`                                     | Public             | Login (returns user + JWT)            |
| Auth         | `GET`   | `/api/auth/me`                                        | Bearer JWT         | Current authenticated profile         |
| Doctors      | `GET`   | `/api/doctors`                                        | Public             | List/filter doctors                   |
| Doctors      | `GET`   | `/api/doctors/:doctorId`                              | Public             | Doctor details                        |
| Doctors      | `GET`   | `/api/doctors/:doctorId/availability?date=YYYY-MM-DD` | Public             | Free vs. booked slots                 |
| Patients     | `GET`   | `/api/patients/me`                                    | Bearer JWT         | Current patient profile               |
| Patients     | `GET`   | `/api/patients/:patientId/appointments`               | Owner / Admin      | Patient appointment list              |
| Appointments | `POST`  | `/api/appointments`                                   | Bearer JWT         | Book slot (conflict-safe)             |
| Appointments | `GET`   | `/api/appointments/:appointmentId`                    | Owner / Dr / Admin | Appointment detail                    |
| Appointments | `PATCH` | `/api/appointments/:appointmentId`                    | Owner / Dr / Admin | Reschedule/update                     |
| Appointments | `PATCH` | `/api/appointments/:appointmentId/cancel`             | Owner / Dr / Admin | Cancel & free slot                    |

---

## Testing Instructions & Results

```bash
npm --prefix server run typecheck
npm --prefix server run lint
npm --prefix server run build
npm --prefix server test

npm --prefix client run typecheck
npm --prefix client run build
```

### Actual Test Results (2026-12-30)

- **`server` `typecheck` / `lint` / `build`:** Exit `0` / Exit `0` / Exit `0`
- **`client` `typecheck` / `build`:** Exit `0` / Exit `0` (`dist/assets/index-*.js` `227.38 kB`, built in `3.82 s`)
- **`vitest run`:** **9/9 test files passed, 31/31 tests passed** (`32.21 s`)

| Suite                              | Passed |  Duration | Scope                                                                                                                         |
| ---------------------------------- | -----: | --------: | ----------------------------------------------------------------------------------------------------------------------------- |
| `tests/models.user.test.ts`        |      4 | `1223 ms` | Valid/trim/lowercase, `select: false`, invalid fields/DOB/enum, `E11000` dup email, virtual `patientProfile` & `appointments` |
| `tests/models.doctor.test.ts`      |      3 |  `813 ms` | Bounds/enums/slot regex, virtual `fullName` & `appointments`, sparse unique `userId`                                          |
| `tests/models.patient.test.ts`     |      3 | `1081 ms` | Age/gender/bloodGroup/subdoc validation, `fullName` + `appointments` populate, 1:1 `E11000`                                   |
| `tests/models.appointment.test.ts` |      3 |  `763 ms` | Calendar/slot/status/ObjectId validation, virtuals & populate, partial unique index + rebook after cancel                     |
| `tests/health-and-errors.test.ts`  |      6 |  `910 ms` | Health + DB state, 404, malformed JSON, CORS 403, masked 500, `parseEnv`                                                      |
| `tests/auth.test.ts`               |      5 |  `781 ms` | Register, dup 409, strict validation 400, login 401, protected `/me`                                                          |
| `tests/doctors.test.ts`            |      3 |  `778 ms` | Filtering, invalid ID 400 / 404, invalid date & availability                                                                  |
| `tests/patients.test.ts`           |      1 |  `801 ms` | Auth 401, own list 200, cross-patient 403, bad ID 400                                                                         |
| `tests/appointments.test.ts`       |      3 | `1017 ms` | Book, dup 409, cancel/rebook, past/off-day/bad slot, concurrent `[201, 409]`, reschedule, role guard                          |

---

## Performance Measurements (Actual)

Run `npm --prefix server run benchmark` (`NODE_ENV=production`, `bcrypt` cost=10, local in-memory MongoDB `8.3.16`).

**Machine:** Windows (`win32` `10.0.26300`, `x64`), 11th Gen Intel Core i5-11400H (12 cores), `16.89 GB` RAM, Node `v24.15.0`, npm `12.0.1`.

- **MongoDB connection time (`mongoose.connect`):** **`23.72 ms`** _(note: local dev server boot against already-running MongoDB on `127.0.0.1:27017` measured `28.7 ms` total startup)_
- **Benchmark full startup (connect + import + index sync + listen):** **`784.01 ms`**

### Schema Validation Time (`n = 100`, no DB write)

| Operation                     | Avg (ms) | Min (ms) | Max (ms) |
| ----------------------------- | -------: | -------: | -------: |
| `UserModel.validate()`        | **0.17** |     0.05 |     2.23 |
| `DoctorModel.validate()`      | **0.30** |     0.07 |     2.37 |
| `PatientModel.validate()`     | **0.26** |     0.11 |     3.70 |
| `AppointmentModel.validate()` | **0.11** |     0.06 |     0.52 |

### Database Query Execution Time (`n = 50`)

| Query                                                   | Avg (ms) | Min (ms) | Max (ms) |
| ------------------------------------------------------- | -------: | -------: | -------: |
| `DoctorModel.find({ department, isAvailable })`         | **1.89** |     0.94 |     5.39 |
| `DoctorModel.findById()`                                | **1.36** |     0.73 |     4.79 |
| `PatientModel.findOne().populate(userId, appointments)` | **4.65** |     2.33 |    14.51 |
| `AppointmentModel.find({ patient }).populate(doctor)`   | **3.57** |     1.71 |     6.93 |

### HTTP API Response Time

| Endpoint                                    | Samples | Avg Wall (ms) | Min–Max (ms) | Avg `X-Response-Time-Ms` |
| ------------------------------------------- | ------: | ------------: | -----------: | -----------------------: |
| `GET /api/health`                           |      20 |      **1.48** |    0.67–2.77 |                 **0.16** |
| `GET /api/doctors`                          |      20 |      **5.09** |   3.25–12.63 |                 **3.51** |
| `GET /api/doctors/:id`                      |      20 |      **4.11** |    2.65–7.73 |                 **2.58** |
| `GET /api/patients/:id/appointments` (auth) |      20 |      **7.80** |   6.31–12.97 |                 **6.66** |
| `POST /api/auth/login` (`bcrypt` cost=10)   |      10 |     **67.28** |  57.95–84.11 |                **65.42** |
| `POST /api/auth/register` (Zod `400`)       |      20 |      **2.27** |    1.06–3.57 |                 **0.67** |
| `GET /api/unknown` (`404`)                  |      20 |      **1.30** |    0.61–2.40 |                 **0.26** |

---

## GitHub Actions CI

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs on every `push` and `pull_request` to `main`:

- Spins up a **`mongo:7` service container** with `mongosh` healthchecks and passes `TEST_MONGODB_URI` to `npm test` (real MongoDB in CI; `mongodb-memory-server` fallback locally).
- Runs `typecheck`, `lint`, `build`, and `npm test` for `server/`, plus `typecheck` and `build` for `client/`.

---

## Running Locally (Without Docker)

```bash
# Requires local MongoDB on 127.0.0.1:27017 (or configured MONGODB_URI in server/.env)
npm run dev       # Frontend (:5173) + Backend (:5000) via concurrently
npm run client    # Frontend only
npm run server    # Backend only
```

---

## Design Decisions & Known Limitations

- **`Appointment.patient` references `User`:** Preserves 100% Day 9 API compatibility while `Patient` adds rich clinical profile data (`age`, `gender`, `medicalHistory`, `emergencyContact`) linked 1:1 via `userId` and virtual `appointments`.
- **Docker live run not executed yet:** `docker compose config` passed, but Docker Desktop engine was stopped during verification.
- **Next milestones:** Patient profile CRUD routes, Doctor/Admin management routes, frontend Vite `/api` proxy + React dashboards, rate limiting on `/api/auth/*`, DB seeding CLI, and reviewing 3 transitive `server` `npm audit` advisories.
- Local PDF documentation (`docs/`) and `.env*` secrets remain excluded from Git via `.gitignore`.
