import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { env } from '../src/config/env.js';
import { resetAuthRateLimits } from '../src/middleware/rateLimitAuth.js';
import { AppointmentModel } from '../src/models/appointment.model.js';
import { DoctorModel } from '../src/models/doctor.model.js';
import { UserModel } from '../src/models/user.model.js';
import { JWT_AUDIENCE, JWT_ISSUER } from '../src/utils/token.js';
import { buildCookieHeader, loginSession, registerSession } from './helpers/authSession.js';

function getNextMonday(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + ((8 - date.getUTCDay()) % 7 || 7));
  return date.toISOString().slice(0, 10);
}

describe('Security, Authorization & Ownership Edge Cases', () => {
  beforeEach(() => resetAuthRateLimits());

  it('rejects expired, malformed, and wrong-issuer JWT cookies', async () => {
    const expired = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', role: 'patient', tv: 0 },
      env.JWT_SECRET,
      {
        algorithm: 'HS256',
        expiresIn: -10,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      },
    );
    const expRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', buildCookieHeader(expired, ''));
    expect(expRes.status).toBe(401);
    expect(expRes.body.error.code).toBe('TOKEN_EXPIRED');

    const malformedRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', buildCookieHeader('not-a-jwt', ''));
    expect(malformedRes.status).toBe(401);
    expect(malformedRes.body.error.code).toBe('INVALID_TOKEN');

    const wrongIssuer = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', role: 'patient', tv: 0 },
      env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: '1h', issuer: 'evil-issuer', audience: JWT_AUDIENCE },
    );
    const badIssRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', buildCookieHeader(wrongIssuer, ''));
    expect(badIssRes.status).toBe(401);
  });

  it('enforces CSRF double-submit token and Origin header validation on mutations', async () => {
    const session = await registerSession({
      name: 'CSRF Tester',
      email: 'csrf@example.com',
      password: 'Password123',
    });
    const cookieHeader = buildCookieHeader(session.authCookie, session.csrfToken);

    const missingCsrf = await request(app).post('/api/auth/logout').set('Cookie', cookieHeader);
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe('CSRF_INVALID');

    const wrongCsrf = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', 'mismatched-token');
    expect(wrongCsrf.status).toBe(403);
    expect(wrongCsrf.body.error.code).toBe('CSRF_INVALID');

    const badOrigin = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', session.csrfToken)
      .set('Origin', 'https://attacker.example.com');
    expect(badOrigin.status).toBe(403);
    expect(['CORS_FORBIDDEN', 'CSRF_ORIGIN_DENIED']).toContain(badOrigin.body.error.code);
  });

  it('blocks repeated failed login attempts with 429 Too Many Requests', async () => {
    let lastStatus = 0;
    let retryAfter: string | undefined;

    for (let i = 0; i <= env.AUTH_RATE_LIMIT_MAX; i++) {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bruteforce@example.com',
        password: 'WrongPassword1',
      });
      lastStatus = res.status;
      retryAfter = res.headers['retry-after'];
    }

    expect(lastStatus).toBe(429);
    expect(Number(retryAfter)).toBeGreaterThanOrEqual(1);
  });

  it('rejects disabled accounts both on login and on existing valid JWT cookies', async () => {
    const session = await registerSession({
      name: 'Disabled User',
      email: 'disabled@example.com',
      password: 'Password123',
    });

    await UserModel.findByIdAndUpdate(session.user.id, { isActive: false });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', buildCookieHeader(session.authCookie, session.csrfToken));
    expect(meRes.status).toBe(403);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'disabled@example.com',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(403);
  });

  it('enforces RBAC across Patient, Doctor, Admin and blocks cross-doctor appointment access', async () => {
    const hash = await bcrypt.hash('Password123', 4);

    const adminUser = await UserModel.create({
      name: 'Admin User',
      email: 'admin.sec@mediorbit.dev',
      password: hash,
      role: 'admin',
    });
    const docUserA = await UserModel.create({
      name: 'Dr. Alice',
      email: 'alice@mediorbit.dev',
      password: hash,
      role: 'doctor',
    });
    const docUserB = await UserModel.create({
      name: 'Dr. Bob',
      email: 'bob@mediorbit.dev',
      password: hash,
      role: 'doctor',
    });

    const docA = await DoctorModel.create({
      name: 'Dr. Alice',
      email: 'alice@mediorbit.dev',
      userId: docUserA._id,
      specialization: 'Cardiology',
      department: 'Cardiology',
      experienceYears: 10,
      consultationFee: 1200,
      availableDays: ['Monday'],
      availableSlots: ['09:00'],
    });
    await DoctorModel.create({
      name: 'Dr. Bob',
      email: 'bob@mediorbit.dev',
      userId: docUserB._id,
      specialization: 'Neurology',
      department: 'Neurology',
      experienceYears: 8,
      consultationFee: 1500,
      availableDays: ['Monday'],
      availableSlots: ['09:00'],
    });

    const patientSession = await registerSession({
      name: 'Patient Sec',
      email: 'pat.sec@example.com',
      password: 'Password123',
    });
    const adminSession = await loginSession(adminUser.email, 'Password123');
    const docASession = await loginSession(docUserA.email, 'Password123');
    const docBSession = await loginSession(docUserB.email, 'Password123');

    const appt = await AppointmentModel.create({
      patient: patientSession.user.id,
      doctor: docA._id,
      department: 'Cardiology',
      appointmentDate: getNextMonday(),
      timeSlot: '09:00',
      reason: 'Private cardiology consultation',
    });

    // Patient cannot access admin dashboard
    const patAdmin = await request(app)
      .get('/api/dashboard/admin')
      .set('Cookie', buildCookieHeader(patientSession.authCookie, patientSession.csrfToken));
    expect(patAdmin.status).toBe(403);

    // Doctor cannot access admin dashboard
    const docAdmin = await request(app)
      .get('/api/dashboard/admin')
      .set('Cookie', buildCookieHeader(docASession.authCookie, docASession.csrfToken));
    expect(docAdmin.status).toBe(403);

    // Doctor B cannot view or update Doctor A's appointment
    const crossRead = await request(app)
      .get(`/api/appointments/${appt._id}`)
      .set('Cookie', buildCookieHeader(docBSession.authCookie, docBSession.csrfToken));
    expect(crossRead.status).toBe(403);

    // Doctor A CAN view their own assigned appointment
    const ownRead = await request(app)
      .get(`/api/appointments/${appt._id}`)
      .set('Cookie', buildCookieHeader(docASession.authCookie, docASession.csrfToken));
    expect(ownRead.status).toBe(200);

    // Admin CAN access hospital dashboard
    const adminOk = await request(app)
      .get('/api/dashboard/admin')
      .set('Cookie', buildCookieHeader(adminSession.authCookie, adminSession.csrfToken));
    expect(adminOk.status).toBe(200);
  });
});
