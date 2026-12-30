import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { DoctorModel } from '../src/models/doctor.model.js';

async function seedDoctors() {
  return DoctorModel.create([
    {
      name: 'Dr. Ananya Rao',
      email: 'ananya.rao@mediorbit.dev',
      specialization: 'Cardiology',
      department: 'Cardiology',
      qualifications: ['MD', 'DM Cardiology'],
      experienceYears: 12,
      consultationFee: 1200,
      availableDays: ['Monday', 'Wednesday', 'Friday'],
      availableSlots: ['09:00', '10:00', '11:00'],
      isAvailable: true,
    },
    {
      name: 'Dr. Vikram Nair',
      email: 'vikram.nair@mediorbit.dev',
      specialization: 'Neurology',
      department: 'Neurology',
      qualifications: ['MD', 'DM Neurology'],
      experienceYears: 9,
      consultationFee: 1500,
      availableDays: ['Tuesday', 'Thursday'],
      availableSlots: ['14:00', '15:00'],
      isAvailable: true,
    },
    {
      name: 'Dr. Meera Iyer',
      email: 'meera.iyer@mediorbit.dev',
      specialization: 'Pediatrics',
      department: 'Pediatrics',
      qualifications: ['MD Pediatrics'],
      experienceYears: 7,
      consultationFee: 900,
      availableDays: ['Monday'],
      availableSlots: ['09:00'],
      isAvailable: false,
    },
  ]);
}

describe('Doctors API (/api/doctors)', () => {
  it('lists only available doctors by default and supports filtering', async () => {
    await seedDoctors();

    const all = await request(app).get('/api/doctors');
    expect(all.status).toBe(200);
    expect(all.body.meta.count).toBe(2);

    const cardio = await request(app).get('/api/doctors?department=cardiology');
    expect(cardio.status).toBe(200);
    expect(cardio.body.meta.count).toBe(1);
    expect(cardio.body.data.doctors[0].name).toBe('Dr. Ananya Rao');

    const includeUnavailable = await request(app).get('/api/doctors?onlyAvailable=false');
    expect(includeUnavailable.status).toBe(200);
    expect(includeUnavailable.body.meta.count).toBe(3);
  });

  it('returns doctor details, 400 for invalid ID, and 404 for missing doctor', async () => {
    const [doctor] = await seedDoctors();

    const ok = await request(app).get(`/api/doctors/${doctor._id}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.doctor.email).toBe('ananya.rao@mediorbit.dev');

    const invalid = await request(app).get('/api/doctors/not-a-valid-id');
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');

    const missingId = new mongoose.Types.ObjectId().toString();
    const missing = await request(app).get(`/api/doctors/${missingId}`);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });

  it('validates date query and returns availability slots', async () => {
    const [doctor] = await seedDoctors();

    const badDate = await request(app).get(
      `/api/doctors/${doctor._id}/availability?date=2026-02-30`,
    );
    expect(badDate.status).toBe(400);

    // 2027-01-04 is a Monday
    const avail = await request(app).get(`/api/doctors/${doctor._id}/availability?date=2027-01-04`);
    expect(avail.status).toBe(200);
    expect(avail.body.data.weekday).toBe('Monday');
    expect(avail.body.data.availableSlots).toEqual(['09:00', '10:00', '11:00']);
  });
});
