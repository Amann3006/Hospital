import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { AppointmentModel } from '../src/models/appointment.model.js';
import { DoctorModel } from '../src/models/doctor.model.js';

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

  const patient = await request(app).post('/api/auth/register').send({
    name: 'Riya Kapoor',
    email: 'riya@example.com',
    password: 'Password123',
  });

  const otherPatient = await request(app).post('/api/auth/register').send({
    name: 'Dev Patel',
    email: 'dev@example.com',
    password: 'Password123',
  });

  return {
    doctor,
    token: patient.body.data.token as string,
    otherToken: otherPatient.body.data.token as string,
    nextMonday: getNextWeekday(1),
    nextTuesday: getNextWeekday(2),
    nextWednesday: getNextWeekday(3),
  };
}

describe('Appointments API (/api/appointments)', () => {
  it('books an appointment, prevents double-booking (409), and frees slot on cancel', async () => {
    const { doctor, token, otherToken, nextMonday } = await setupContext();

    const book1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextMonday,
        timeSlot: '09:00',
        reason: 'Annual cardiac checkup',
      });
    expect(book1.status).toBe(201);
    expect(book1.body.data.appointment.status).toBe('scheduled');
    const appointmentId = book1.body.data.appointment._id;

    // Duplicate slot must return 409
    const duplicate = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextMonday,
        timeSlot: '09:00',
        reason: 'Competing booking attempt',
      });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('CONFLICT');

    // Availability endpoint reflects booked slot
    const avail = await request(app).get(
      `/api/doctors/${doctor._id}/availability?date=${nextMonday}`,
    );
    expect(avail.body.data.bookedSlots).toEqual(['09:00']);
    expect(avail.body.data.availableSlots).toEqual(['10:00', '11:00']);

    // Cancel frees the slot
    const cancelled = await request(app)
      .patch(`/api/appointments/${appointmentId}/cancel`)
      .set('Authorization', `Bearer ${token}`)
      .send({ notes: 'Need to travel' });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.appointment.status).toBe('cancelled');

    // Rebooking the cancelled slot now succeeds
    const rebook = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextMonday,
        timeSlot: '09:00',
        reason: 'Taking newly freed slot',
      });
    expect(rebook.status).toBe(201);
  });

  it('rejects past dates, unavailable days, invalid slots, and concurrent races safely', async () => {
    const { doctor, token, otherToken, nextTuesday, nextMonday } = await setupContext();

    const past = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: '2020-01-01',
        timeSlot: '09:00',
        reason: 'Past appointment test',
      });
    expect(past.status).toBe(400);

    const wrongDay = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextTuesday,
        timeSlot: '09:00',
        reason: 'Doctor off on Tuesday',
      });
    expect(wrongDay.status).toBe(409);

    const badSlot = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextMonday,
        timeSlot: '22:00',
        reason: 'Outside doctor slot list',
      });
    expect(badSlot.status).toBe(400);

    // Ensure unique partial index is synced and fire two concurrent requests
    await AppointmentModel.syncIndexes();
    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          doctorId: String(doctor._id),
          appointmentDate: nextMonday,
          timeSlot: '11:00',
          reason: 'Concurrent race A',
        }),
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${otherToken}`)
        .send({
          doctorId: String(doctor._id),
          appointmentDate: nextMonday,
          timeSlot: '11:00',
          reason: 'Concurrent race B',
        }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
  });

  it('supports rescheduling and blocks patient from marking completed', async () => {
    const { doctor, token, nextMonday, nextWednesday } = await setupContext();

    const created = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        doctorId: String(doctor._id),
        appointmentDate: nextMonday,
        timeSlot: '10:00',
        reason: 'Follow-up checkup',
      });
    const appointmentId = created.body.data.appointment._id;

    const reschedule = await request(app)
      .patch(`/api/appointments/${appointmentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ appointmentDate: nextWednesday, timeSlot: '11:00' });
    expect(reschedule.status).toBe(200);
    expect(reschedule.body.data.appointment.appointmentDate).toBe(nextWednesday);
    expect(reschedule.body.data.appointment.timeSlot).toBe('11:00');

    const escalate = await request(app)
      .patch(`/api/appointments/${appointmentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'completed' });
    expect(escalate.status).toBe(403);
  });
});
