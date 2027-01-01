import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { resetAuthRateLimits } from '../src/middleware/rateLimitAuth.js';
import { DoctorModel } from '../src/models/doctor.model.js';
import { buildCookieHeader, registerSession } from './helpers/authSession.js';

function getNextMonday(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + ((8 - date.getUTCDay()) % 7 || 7));
  return date.toISOString().slice(0, 10);
}

describe('Patients API (/api/patients)', () => {
  beforeEach(() => resetAuthRateLimits());

  it('allows authenticated patient to fetch own profile and appointments, blocking other patients', async () => {
    const doctor = await DoctorModel.create({
      name: 'Dr. Kabir Sen',
      email: 'kabir.sen@mediorbit.dev',
      specialization: 'Dermatology',
      department: 'Dermatology',
      experienceYears: 8,
      consultationFee: 800,
      availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      availableSlots: ['10:00', '11:00'],
      isAvailable: true,
    });

    const p1 = await registerSession({
      name: 'Patient One',
      email: 'p1@example.com',
      password: 'Password123',
    });
    const p2 = await registerSession({
      name: 'Patient Two',
      email: 'p2@example.com',
      password: 'Password123',
    });

    const p1Cookie = buildCookieHeader(p1.authCookie, p1.csrfToken);
    const p2Cookie = buildCookieHeader(p2.authCookie, p2.csrfToken);

    await request(app)
      .post('/api/appointments')
      .set('Cookie', p1Cookie)
      .set('X-CSRF-Token', p1.csrfToken)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: getNextMonday(),
        timeSlot: '10:00',
        reason: 'Skin consultation follow-up',
      });

    const unauth = await request(app).get(`/api/patients/${p1.user.id}/appointments`);
    expect(unauth.status).toBe(401);

    const own = await request(app)
      .get(`/api/patients/${p1.user.id}/appointments`)
      .set('Cookie', p1Cookie);
    expect(own.status).toBe(200);
    expect(own.body.meta.count).toBe(1);

    const forbidden = await request(app)
      .get(`/api/patients/${p1.user.id}/appointments`)
      .set('Cookie', p2Cookie);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');

    const badId = await request(app)
      .get('/api/patients/bad-id/appointments')
      .set('Cookie', p1Cookie);
    expect(badId.status).toBe(400);
  });
});
