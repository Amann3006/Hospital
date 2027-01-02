import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'production';
process.env.PORT = '5001';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/mediorbit-bench';
process.env.JWT_SECRET = 'benchmark-only-secret-key-with-at-least-32-chars';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.COOKIE_SECURE = 'false';
process.env.AUTH_RATE_LIMIT_MAX = '1000';
process.env.BCRYPT_SALT_ROUNDS = '10';
process.env.JSON_BODY_LIMIT = '100kb';

interface Metric {
  name: string;
  samples: number;
  avgMs: number;
  minMs: number;
  maxMs: number;
  middlewareAvgMs: number;
}

function getCookie(headers: Headers, name: string): string {
  const list = headers.getSetCookie?.() ?? [];
  for (const h of list) {
    const pair = h.split(';')[0];
    if (pair.startsWith(`${name}=`)) return pair.slice(name.length + 1);
  }
  return '';
}

async function measure(
  name: string,
  url: string,
  init: RequestInit,
  samples: number,
): Promise<Metric> {
  const wallTimes: number[] = [];
  const mwTimes: number[] = [];

  for (let i = 0; i < samples; i++) {
    const start = process.hrtime.bigint();
    const res = await fetch(url, init);
    await res.text();
    wallTimes.push(Number(process.hrtime.bigint() - start) / 1_000_000);
    mwTimes.push(Number(res.headers.get('x-response-time-ms') ?? 0));
  }

  const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
  return {
    name,
    samples,
    avgMs: Number(avg(wallTimes).toFixed(2)),
    minMs: Number(Math.min(...wallTimes).toFixed(2)),
    maxMs: Number(Math.max(...wallTimes).toFixed(2)),
    middlewareAvgMs: Number(avg(mwTimes).toFixed(2)),
  };
}

async function main() {
  const mongo = await MongoMemoryServer.create();
  const bootStart = process.hrtime.bigint();
  await mongoose.connect(mongo.getUri());

  const { app } = await import('../src/app.js');
  const { UserModel } = await import('../src/models/user.model.js');
  const { DoctorModel } = await import('../src/models/doctor.model.js');
  const { AppointmentModel } = await import('../src/models/appointment.model.js');
  await Promise.all([
    UserModel.syncIndexes(),
    DoctorModel.syncIndexes(),
    AppointmentModel.syncIndexes(),
  ]);

  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const startupMs = Number(process.hrtime.bigint() - bootStart) / 1_000_000;

  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No port');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  // Register once & capture cookies
  const regStart = process.hrtime.bigint();
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Benchmark Patient',
      email: 'bench@example.com',
      password: 'Password123',
    }),
  });
  await regRes.text();
  const registerMs = Number(process.hrtime.bigint() - regStart) / 1_000_000;
  const registerMwMs = Number(regRes.headers.get('x-response-time-ms') ?? 0);

  const authCookie = getCookie(regRes.headers, 'mediorbit_auth');
  const csrfToken = getCookie(regRes.headers, 'mediorbit_csrf');
  const cookieHeader = `mediorbit_auth=${authCookie}; mediorbit_csrf=${csrfToken}`;

  // Seed realistic doctors & an appointment for Day 11 sync endpoint benchmarks
  const nextMondayDate = new Date();
  nextMondayDate.setUTCDate(nextMondayDate.getUTCDate() + ((8 - nextMondayDate.getUTCDay()) % 7 || 7));
  const nextMonday = nextMondayDate.toISOString().slice(0, 10);

  const [cardioDoc] = await DoctorModel.create([
    {
      name: 'Dr. Ananya Rao',
      email: 'ananya.bench@mediorbit.dev',
      specialization: 'Interventional Cardiology',
      department: 'Cardiology',
      experienceYears: 12,
      consultationFee: 1400,
      availableDays: ['Monday', 'Wednesday', 'Friday'],
      availableSlots: ['09:00', '10:00', '11:00'],
      isAvailable: true,
    },
    {
      name: 'Dr. Rohan Kapoor',
      email: 'rohan.bench@mediorbit.dev',
      specialization: 'Neurology',
      department: 'Neurology',
      experienceYears: 10,
      consultationFee: 1500,
      availableDays: ['Monday', 'Tuesday', 'Thursday'],
      availableSlots: ['09:30', '10:30', '14:00'],
      isAvailable: true,
    },
  ]);

  const patientUser = await UserModel.findOne({ email: 'bench@example.com' }).lean();
  if (patientUser && cardioDoc) {
    await AppointmentModel.create({
      patient: patientUser._id,
      doctor: cardioDoc._id,
      department: cardioDoc.department,
      appointmentDate: nextMonday,
      timeSlot: '09:00',
      reason: 'Benchmark cardiac checkup',
      status: 'scheduled',
    });
  }

  // Create admin user for admin dashboard stats benchmark
  const bcryptMod = await import('bcrypt');
  const adminHash = await bcryptMod.default.hash('Password123', 10);
  await UserModel.create({
    name: 'Benchmark Admin',
    email: 'admin.bench@mediorbit.dev',
    password: adminHash,
    role: 'admin',
  });
  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin.bench@mediorbit.dev', password: 'Password123' }),
  });
  await adminLoginRes.text();
  const adminCookieHeader = `mediorbit_auth=${getCookie(adminLoginRes.headers, 'mediorbit_auth')}; mediorbit_csrf=${getCookie(adminLoginRes.headers, 'mediorbit_csrf')}`;

  // Warmup
  await fetch(`${baseUrl}/api/health`);

  const endpoints: Metric[] = [
    await measure(
      'GET /api/health (unauthenticated baseline)',
      `${baseUrl}/api/health`,
      { method: 'GET' },
      20,
    ),
    await measure(
      'GET /api/auth/me (cookie JWT + DB user check)',
      `${baseUrl}/api/auth/me`,
      { method: 'GET', headers: { Cookie: cookieHeader } },
      20,
    ),
    await measure(
      'GET /api/appointments (patient-scoped list)',
      `${baseUrl}/api/appointments`,
      { method: 'GET', headers: { Cookie: cookieHeader } },
      20,
    ),
    await measure(
      'GET /api/doctors?search=cardio (doctor search)',
      `${baseUrl}/api/doctors?search=cardio`,
      { method: 'GET' },
      20,
    ),
    await measure(
      'GET /api/dashboard/patient (full dashboard hydration)',
      `${baseUrl}/api/dashboard/patient`,
      { method: 'GET', headers: { Cookie: cookieHeader } },
      20,
    ),
    await measure(
      'GET /api/dashboard/admin (hospital stats aggregation)',
      `${baseUrl}/api/dashboard/admin`,
      { method: 'GET', headers: { Cookie: adminCookieHeader } },
      20,
    ),
    await measure(
      'POST /api/auth/login (bcrypt cost=10 + Set-Cookie)',
      `${baseUrl}/api/auth/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bench@example.com', password: 'Password123' }),
      },
      10,
    ),
    await measure(
      'POST /api/auth/logout (missing CSRF -> 403)',
      `${baseUrl}/api/auth/logout`,
      { method: 'POST', headers: { Cookie: cookieHeader } },
      20,
    ),
  ];

  console.log(
    JSON.stringify(
      {
        productionStartupMs: Number(startupMs.toFixed(2)),
        singleShotRegister: {
          wallMs: Number(registerMs.toFixed(2)),
          middlewareMs: Number(registerMwMs.toFixed(2)),
        },
        endpoints,
      },
      null,
      2,
    ),
  );

  await new Promise<void>((resolve) => server.close(() => resolve()));
  await mongoose.disconnect();
  await mongo.stop();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
