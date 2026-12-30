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
  middlewareAvgMs?: number;
}

async function timeFn(name: string, fn: () => Promise<unknown>, samples: number): Promise<Metric> {
  const times: number[] = [];
  for (let i = 0; i < samples; i++) {
    const start = process.hrtime.bigint();
    await fn();
    times.push(Number(process.hrtime.bigint() - start) / 1_000_000);
  }
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  return {
    name,
    samples,
    avgMs: Number(avg.toFixed(2)),
    minMs: Number(Math.min(...times).toFixed(2)),
    maxMs: Number(Math.max(...times).toFixed(2)),
  };
}

async function measureHttp(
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

  const connectStart = process.hrtime.bigint();
  await mongoose.connect(mongo.getUri());
  const mongoConnectMs = Number(process.hrtime.bigint() - connectStart) / 1_000_000;

  const { app } = await import('../src/app.js');
  const { UserModel } = await import('../src/models/user.model.js');
  const { DoctorModel } = await import('../src/models/doctor.model.js');
  const { PatientModel } = await import('../src/models/patient.model.js');
  const { AppointmentModel } = await import('../src/models/appointment.model.js');

  await Promise.all([
    UserModel.syncIndexes(),
    DoctorModel.syncIndexes(),
    PatientModel.syncIndexes(),
    AppointmentModel.syncIndexes(),
  ]);

  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const startupMs = Number(process.hrtime.bigint() - bootStart) / 1_000_000;

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to resolve ephemeral port');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;

  // Seed sample doctor + patient profile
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

  // Schema validation benchmarks (pure Node/Mongoose validation, no DB write)
  const validationMetrics: Metric[] = [
    await timeFn(
      'UserModel.validate() (valid)',
      () =>
        new UserModel({
          name: 'Schema Bench',
          email: 'bench.schema@example.com',
          password: 'hashed-password-value',
          dateOfBirth: '1995-04-12',
        }).validate(),
      100,
    ),
    await timeFn(
      'DoctorModel.validate() (valid)',
      () =>
        new DoctorModel({
          name: 'Dr. Bench',
          email: 'dr.bench@mediorbit.dev',
          specialization: 'Cardiology',
          department: 'Cardiology',
          experienceYears: 8,
          consultationFee: 1000,
        }).validate(),
      100,
    ),
    await timeFn(
      'PatientModel.validate() (valid)',
      () =>
        new PatientModel({
          userId: new mongoose.Types.ObjectId(),
          age: 34,
          gender: 'male',
          phone: '+91 9876543210',
          bloodGroup: 'A+',
          medicalHistory: [{ condition: 'Allergy', diagnosedYear: 2020, isChronic: false }],
        }).validate(),
      100,
    ),
    await timeFn(
      'AppointmentModel.validate() (valid)',
      () =>
        new AppointmentModel({
          patient: new mongoose.Types.ObjectId(),
          doctor: doctor._id,
          department: 'Cardiology',
          appointmentDate: '2027-01-04',
          timeSlot: '09:00',
          reason: 'Validation timing check',
        }).validate(),
      100,
    ),
  ];

  // Register via API & create Patient profile + booking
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
  const { token, user } = regData.data;

  await PatientModel.create({
    userId: user.id,
    age: 30,
    gender: 'male',
    phone: '+91 9876543210',
    bloodGroup: 'O+',
  });

  const date = new Date();
  date.setUTCDate(date.getUTCDate() + ((8 - date.getUTCDay()) % 7 || 7));
  const nextMonday = date.toISOString().slice(0, 10);

  await fetch(`${baseUrl}/api/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      doctorId: String(doctor._id),
      appointmentDate: nextMonday,
      timeSlot: '09:00',
      reason: 'Benchmark consultation',
    }),
  });

  // Database query benchmarks
  const queryMetrics: Metric[] = [
    await timeFn(
      'DoctorModel.find({ department, isAvailable })',
      () => DoctorModel.find({ department: 'Cardiology', isAvailable: true }).exec(),
      50,
    ),
    await timeFn('DoctorModel.findById()', () => DoctorModel.findById(doctor._id).exec(), 50),
    await timeFn(
      'PatientModel.findOne().populate(userId, appointments)',
      () =>
        PatientModel.findOne({ userId: user.id })
          .populate('userId', 'name email role')
          .populate('appointments')
          .exec(),
      50,
    ),
    await timeFn(
      'AppointmentModel.find({ patient }).populate(doctor)',
      () =>
        AppointmentModel.find({ patient: user.id })
          .populate('doctor', 'name specialization department')
          .exec(),
      50,
    ),
  ];

  // Warmup + HTTP API benchmarks
  await fetch(`${baseUrl}/api/health`);
  const endpointMetrics: Metric[] = [
    await measureHttp('GET /api/health', `${baseUrl}/api/health`, { method: 'GET' }, 20),
    await measureHttp('GET /api/doctors', `${baseUrl}/api/doctors`, { method: 'GET' }, 20),
    await measureHttp(
      'GET /api/doctors/:id',
      `${baseUrl}/api/doctors/${doctor._id}`,
      { method: 'GET' },
      20,
    ),
    await measureHttp(
      'GET /api/patients/:id/appointments (auth)',
      `${baseUrl}/api/patients/${user.id}/appointments`,
      { method: 'GET', headers: { Authorization: `Bearer ${token}` } },
      20,
    ),
    await measureHttp(
      'POST /api/auth/login (bcrypt cost=10)',
      `${baseUrl}/api/auth/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bench@example.com', password: 'Password123' }),
      },
      10,
    ),
    await measureHttp(
      'POST /api/auth/register (Zod 400)',
      `${baseUrl}/api/auth/register`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bad', password: '123' }),
      },
      20,
    ),
    await measureHttp('GET /api/unknown (404)', `${baseUrl}/api/unknown`, { method: 'GET' }, 20),
  ];

  console.log(
    JSON.stringify(
      {
        mongoConnectMs: Number(mongoConnectMs.toFixed(2)),
        serverStartupMs: Number(startupMs.toFixed(2)),
        schemaValidation: validationMetrics,
        databaseQueries: queryMetrics,
        endpoints: endpointMetrics,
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
