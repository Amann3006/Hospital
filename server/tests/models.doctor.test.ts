import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { AppointmentModel } from '../src/models/appointment.model.js';
import { DoctorModel } from '../src/models/doctor.model.js';
import { UserModel } from '../src/models/user.model.js';

describe('Doctor Mongoose Schema (doctor.model.ts)', () => {
  it('validates bounds, enums, slot format, and invalid email', async () => {
    const bad = new DoctorModel({
      name: 'D',
      email: 'bad-email',
      specialization: 'X',
      department: 'Y',
      experienceYears: -2,
      consultationFee: -50,
      availableDays: ['Funday'],
      availableSlots: ['25:99'],
    });

    try {
      await bad.validate();
      expect.unreachable('Expected validation failure');
    } catch (error) {
      const err = error as mongoose.Error.ValidationError;
      expect(err.errors.name).toBeDefined();
      expect(err.errors.email).toBeDefined();
      expect(err.errors.experienceYears).toBeDefined();
      expect(err.errors.consultationFee).toBeDefined();
      expect(err.errors.availableDays).toBeDefined();
      expect(err.errors.availableSlots).toBeDefined();
    }
  });

  it('derives virtual fullName from populated User and populates appointments', async () => {
    const user = await UserModel.create({
      name: 'Dr. Kavya Menon',
      email: 'kavya.menon@mediorbit.dev',
      password: 'hashed-password-1',
      role: 'doctor',
    });

    const doctor = await DoctorModel.create({
      name: 'Kavya Menon',
      email: 'kavya.menon@mediorbit.dev',
      userId: user._id,
      specialization: 'Neurology',
      department: 'Neurology',
      qualifications: ['MBBS', 'MD', 'DM'],
      experienceYears: 11,
      consultationFee: 1600,
    });

    // Without populate, falls back to doctor.name
    expect(doctor.fullName).toBe('Kavya Menon');

    await AppointmentModel.create({
      patient: new mongoose.Types.ObjectId(),
      doctor: doctor._id,
      department: 'Neurology',
      appointmentDate: '2027-01-05',
      timeSlot: '10:00',
      reason: 'Migraine assessment',
    });

    const populated = await DoctorModel.findById(doctor._id)
      .populate('userId', 'name email role')
      .populate('appointments');

    expect(populated?.fullName).toBe('Dr. Kavya Menon');
    expect(populated?.get('appointments')).toHaveLength(1);
    const json = populated?.toJSON() as Record<string, unknown>;
    expect(json.fullName).toBe('Dr. Kavya Menon');
  });

  it('enforces 1:1 unique sparse userId linkage (allows multiple null/unset)', async () => {
    await DoctorModel.create({
      name: 'Dr. Unlinked A',
      email: 'unlinked.a@mediorbit.dev',
      specialization: 'General',
      department: 'General',
      experienceYears: 5,
      consultationFee: 500,
    });
    await DoctorModel.create({
      name: 'Dr. Unlinked B',
      email: 'unlinked.b@mediorbit.dev',
      specialization: 'General',
      department: 'General',
      experienceYears: 6,
      consultationFee: 600,
    });

    const sharedUser = await UserModel.create({
      name: 'Dr. Linked',
      email: 'linked@mediorbit.dev',
      password: 'hashed-password-1',
      role: 'doctor',
    });

    await DoctorModel.create({
      name: 'Dr. Linked',
      email: 'linked1@mediorbit.dev',
      userId: sharedUser._id,
      specialization: 'ENT',
      department: 'ENT',
      experienceYears: 4,
      consultationFee: 700,
    });

    let dupCode: number | undefined;
    try {
      await DoctorModel.create({
        name: 'Dr. Linked Dup',
        email: 'linked2@mediorbit.dev',
        userId: sharedUser._id,
        specialization: 'ENT',
        department: 'ENT',
        experienceYears: 4,
        consultationFee: 700,
      });
    } catch (error) {
      dupCode = (error as { code?: number }).code;
    }

    expect(dupCode).toBe(11000);
  });
});
