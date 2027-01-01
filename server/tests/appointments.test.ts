import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { resetAuthRateLimits } from '../src/middleware/rateLimitAuth.js';
import { AppointmentModel } from '../src/models/appointment.model.js';
import { DoctorModel } from '../src/models/doctor.model.js';
import { buildCookieHeader, registerSession } from './helpers/authSession.js';

function getNextWeekday(targetUtcDay: number): string {
  const date = new Date();
  const diff = (targetUtcDay - date.getUTCDay() + 7) % 7 || 7;
  date.setUTCDate(date.getUTCDate() + diff);
  return date.toISOString().slice(0, 10);
}

async function setupContext() {
  const doctor = await DoctorModel.create({
    name: 'Dr. Priya Sharma',
    email: 'priya.sharma@mediorbit.dev',
    specialization: 'Cardiology',
    department: 'Cardiology',
    experienceYears: 14,
    consultationFee: 1400,
    availableDays: ['Monday', 'Wednesday'],
    availableSlots: ['09:00', '10:00', '11:00'],
    isAvailable: true,
  });

  const s1 = await registerSession({
    name: 'Riya Kapoor',
    email: 'riya@example.com',
    password: 'Password123',
  });
  const s2 = await registerSession({
    name: 'Dev Patel',
    email: 'dev@example.com',
    password: 'Password123',
  });

  return {
    doctor,
    cookie1: buildCookieHeader(s1.authCookie, s1.csrfToken),
    csrf1: s1.csrfToken,
    cookie2: buildCookieHeader(s2.authCookie, s2.csrfToken),
    csrf2: s2.csrfToken,
    nextMonday: getNextWeekday(1),
    nextTuesday: getNextWeekday(2),
    nextWednesday: getNextWeekday(3),
  };
}

describe('Appointments API (/api/appointments)', () => {
  beforeEach(() => resetAuthRateLimits());

  it('books an appointment, prevents double-booking (409), and frees slot on cancel', async () => {
    const { doctor, cookie1, csrf1, cookie2, csrf2, nextMonday } = await setupContext();

    const book1 = await request(app)
      .post('/api/appointments')
      .set('Cookie', cookie1)
      .set('X-CSRF-Token', csrf1)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextMonday,
        timeSlot: '09:00',
        reason: 'Annual cardiac checkup',
      });
    expect(book1.status).toBe(201);
    const appointmentId = book1.body.data.appointment._id;

    const duplicate = await request(app)
      .post('/api/appointments')
      .set('Cookie', cookie2)
      .set('X-CSRF-Token', csrf2)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextMonday,
        timeSlot: '09:00',
        reason: 'Competing booking attempt',
      });
    expect(duplicate.status).toBe(409);

    const avail = await request(app).get(
      `/api/doctors/${doctor._id}/availability?date=${nextMonday}`,
    );
    expect(avail.body.data.bookedSlots).toEqual(['09:00']);
    expect(avail.body.data.availableSlots).toEqual(['10:00', '11:00']);

    const cancelled = await request(app)
      .patch(`/api/appointments/${appointmentId}/cancel`)
      .set('Cookie', cookie1)
      .set('X-CSRF-Token', csrf1)
      .send({ notes: 'Need to travel' });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.appointment.status).toBe('cancelled');

    const rebook = await request(app)
      .post('/api/appointments')
      .set('Cookie', cookie2)
      .set('X-CSRF-Token', csrf2)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextMonday,
        timeSlot: '09:00',
        reason: 'Taking newly freed slot',
      });
    expect(rebook.status).toBe(201);
  });

  it('rejects past dates, unavailable days, invalid slots, and concurrent races safely', async () => {
    const { doctor, cookie1, csrf1, cookie2, csrf2, nextTuesday, nextMonday } =
      await setupContext();

    const past = await request(app)
      .post('/api/appointments')
      .set('Cookie', cookie1)
      .set('X-CSRF-Token', csrf1)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: '2020-01-01',
        timeSlot: '09:00',
        reason: 'Past appointment test',
      });
    expect(past.status).toBe(400);

    const wrongDay = await request(app)
      .post('/api/appointments')
      .set('Cookie', cookie1)
      .set('X-CSRF-Token', csrf1)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextTuesday,
        timeSlot: '09:00',
        reason: 'Doctor off on Tuesday',
      });
    expect(wrongDay.status).toBe(409);

    const badSlot = await request(app)
      .post('/api/appointments')
      .set('Cookie', cookie1)
      .set('X-CSRF-Token', csrf1)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextMonday,
        timeSlot: '22:00',
        reason: 'Outside doctor slot list',
      });
    expect(badSlot.status).toBe(400);

    await AppointmentModel.syncIndexes();
    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/appointments')
        .set('Cookie', cookie1)
        .set('X-CSRF-Token', csrf1)
        .send({
          doctorId: String(doctor._id),
          appointmentDate: nextMonday,
          timeSlot: '11:00',
          reason: 'Concurrent race A',
        }),
      request(app)
        .post('/api/appointments')
        .set('Cookie', cookie2)
        .set('X-CSRF-Token', csrf2)
        .send({
          doctorId: String(doctor._id),
          appointmentDate: nextMonday,
          timeSlot: '11:00',
          reason: 'Concurrent race B',
        }),
    ]);

    expect([r1.status, r2.status].sort((a, b) => a - b)).toEqual([201, 409]);
  });

  it('supports rescheduling and blocks patient from marking completed', async () => {
    const { doctor, cookie1, csrf1, nextMonday, nextWednesday } = await setupContext();

    const created = await request(app)
      .post('/api/appointments')
      .set('Cookie', cookie1)
      .set('X-CSRF-Token', csrf1)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextMonday,
        timeSlot: '10:00',
        reason: 'Follow-up checkup',
      });
    const appointmentId = created.body.data.appointment._id;

    const reschedule = await request(app)
      .patch(`/api/appointments/${appointmentId}`)
      .set('Cookie', cookie1)
      .set('X-CSRF-Token', csrf1)
      .send({ appointmentDate: nextWednesday, timeSlot: '11:00' });
    expect(reschedule.status).toBe(200);
    expect(reschedule.body.data.appointment.timeSlot).toBe('11:00');

    const escalate = await request(app)
      .patch(`/api/appointments/${appointmentId}`)
      .set('Cookie', cookie1)
      .set('X-CSRF-Token', csrf1)
      .send({ status: 'completed' });
    expect(escalate.status).toBe(403);
  });
});
