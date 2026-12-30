import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

// Configure deterministic env before importing Express app
process.env.NODE_ENV = 'production';
process.env.PORT = '5001';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/mediorbit-bench';
process.env.JWT_SECRET = 'benchmark-only-secret-key-with-at-least-32-chars';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CORS_ORIGIN = 'http://localhost:5173';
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
    const wallMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    const mwHeader = Number(res.headers.get('x-response-time-ms') ?? 0);
    wallTimes.push(wallMs);
    mwTimes.push(mwHeader);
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
  const { DoctorModel } = await import('../src/models/doctor.model.js');
  const { AppointmentModel } = await import('../src/models/appointment.model.js');
  await Promise.all([DoctorModel.syncIndexes(), AppointmentModel.syncIndexes()]);

  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const startupMs = Number(process.hrtime.bigint() - bootStart) / 1_000_000;

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to resolve ephemeral port');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const doctor = await DoctorModel.create({
    name: 'Dr. Ananya Rao',
    email: 'ananya.rao@mediorbit.dev',
    specialization: 'Cardiology',
    department: 'Cardiology',
    experienceYears: 12,
    consultationFee: 1200,
    availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    availableSlots: ['09:00', '10:00', '11:00', '14:00'],
    isAvailable: true,
  });

  // Register once & obtain JWT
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
  const regData = (await regRes.json()) as { data: { token: string; user: { id: string } } };
  const registerMs = Number(process.hrtime.bigint() - regStart) / 1_000_000;
  const registerMwMs = Number(regRes.headers.get('x-response-time-ms') ?? 0);
  const { token, user } = regData.data;

  // Warmup call
  await fetch(`${baseUrl}/api/health`);

  const date = new Date();
  date.setUTCDate(date.getUTCDate() + ((8 - date.getUTCDay()) % 7 || 7));
  const nextMonday = date.toISOString().slice(0, 10);

  // Single appointment booking measurement
  const bookStart = process.hrtime.bigint();
  const bookRes = await fetch(`${baseUrl}/api/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      doctorId: String(doctor._id),
      appointmentDate: nextMonday,
      timeSlot: '09:00',
      reason: 'Benchmark consultation',
    }),
  });
  await bookRes.text();
  const bookMs = Number(process.hrtime.bigint() - bookStart) / 1_000_000;
  const bookMwMs = Number(bookRes.headers.get('x-response-time-ms') ?? 0);

  const results: Metric[] = [
    await measure('GET /api/health', `${baseUrl}/api/health`, { method: 'GET' }, 20),
    await measure('GET /api/doctors', `${baseUrl}/api/doctors`, { method: 'GET' }, 20),
    await measure(
      'GET /api/doctors/:id',
      `${baseUrl}/api/doctors/${doctor._id}`,
      { method: 'GET' },
      20,
    ),
    await measure(
      'GET /api/patients/:id/appointments (auth)',
      `${baseUrl}/api/patients/${user.id}/appointments`,
      { method: 'GET', headers: { Authorization: `Bearer ${token}` } },
      20,
    ),
    await measure(
      'POST /api/auth/login (bcrypt cost=10)',
      `${baseUrl}/api/auth/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bench@example.com', password: 'Password123' }),
      },
      10,
    ),
    await measure(
      'POST /api/auth/register (Zod 400 validation error)',
      `${baseUrl}/api/auth/register`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bad', password: '123' }),
      },
      20,
    ),
    await measure(
      'GET /api/unknown (404 error handler)',
      `${baseUrl}/api/unknown`,
      { method: 'GET' },
      20,
    ),
  ];

  console.log(
    JSON.stringify(
      {
        serverStartupMs: Number(startupMs.toFixed(2)),
        singleShot: {
          registerMs: Number(registerMs.toFixed(2)),
          registerMwMs: Number(registerMwMs.toFixed(2)),
          bookAppointmentMs: Number(bookMs.toFixed(2)),
          bookAppointmentMwMs: Number(bookMwMs.toFixed(2)),
        },
        endpoints: results,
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
