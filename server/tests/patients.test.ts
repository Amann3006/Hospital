import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { DoctorModel } from '../src/models/doctor.model.js';

function getNextMonday(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + ((8 - date.getUTCDay()) % 7 || 7));
  return date.toISOString().slice(0, 10);
}

describe('Patients API (/api/patients)', () => {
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

    const p1 = await request(app).post('/api/auth/register').send({
      name: 'Patient One',
      email: 'p1@example.com',
      password: 'Password123',
    });
    const p2 = await request(app).post('/api/auth/register').send({
      name: 'Patient Two',
      email: 'p2@example.com',
      password: 'Password123',
    });

    await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${p1.body.data.token}`)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: getNextMonday(),
        timeSlot: '10:00',
        reason: 'Skin consultation follow-up',
      });

    const unauth = await request(app).get(`/api/patients/${p1.body.data.user.id}/appointments`);
    expect(unauth.status).toBe(401);

    const own = await request(app)
      .get(`/api/patients/${p1.body.data.user.id}/appointments`)
      .set('Authorization', `Bearer ${p1.body.data.token}`);
    expect(own.status).toBe(200);
    expect(own.body.meta.count).toBe(1);

    const forbidden = await request(app)
      .get(`/api/patients/${p1.body.data.user.id}/appointments`)
      .set('Authorization', `Bearer ${p2.body.data.token}`);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');

    const badId = await request(app)
      .get('/api/patients/bad-id/appointments')
      .set('Authorization', `Bearer ${p1.body.data.token}`);
    expect(badId.status).toBe(400);
  });
});
