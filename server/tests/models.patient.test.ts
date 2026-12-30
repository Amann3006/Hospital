import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { AppointmentModel } from '../src/models/appointment.model.js';
import { PatientModel } from '../src/models/patient.model.js';
import { UserModel } from '../src/models/user.model.js';

describe('Patient Mongoose Schema (patient.model.ts)', () => {
  it('validates age bounds, gender enum, blood group, phone, and medicalHistory subdocs', async () => {
    const bad = new PatientModel({
      userId: 'not-an-objectid',
      age: 150,
      gender: 'unknown-value',
      phone: 'abc',
      bloodGroup: 'Z+',
      medicalHistory: [{ condition: 'A', diagnosedYear: 1800 }],
    });

    try {
      await bad.validate();
      expect.unreachable('Expected validation failure');
    } catch (error) {
      const err = error as mongoose.Error.ValidationError;
      expect(err.errors.userId).toBeDefined();
      expect(err.errors.age).toBeDefined();
      expect(err.errors.gender).toBeDefined();
      expect(err.errors.phone).toBeDefined();
      expect(err.errors.bloodGroup).toBeDefined();
      expect(err.errors['medicalHistory.0.condition']).toBeDefined();
      expect(err.errors['medicalHistory.0.diagnosedYear']).toBeDefined();
    }
  });

  it('creates a valid patient profile, exposes fullName virtual, and populates appointments', async () => {
    const user = await UserModel.create({
      name: 'Neha Kulkarni',
      email: 'neha@example.com',
      password: 'hashed-password-1',
    });

    await PatientModel.create({
      userId: user._id,
      age: 29,
      gender: 'female',
      phone: '+91 9876501234',
      bloodGroup: 'O+',
      medicalHistory: [
        { condition: 'Mild asthma', diagnosedYear: 2018, isChronic: true, notes: 'Inhaler PRN' },
      ],
      emergencyContact: {
        name: 'Arjun Kulkarni',
        relationship: 'Brother',
        phone: '+91 9876509999',
      },
    });

    await AppointmentModel.create({
      patient: user._id,
      doctor: new mongoose.Types.ObjectId(),
      department: 'Pulmonology',
      appointmentDate: '2027-01-06',
      timeSlot: '11:00',
      reason: 'Annual respiratory checkup',
    });

    const populated = await PatientModel.findOne({ userId: user._id })
      .populate('userId', 'name email role')
      .populate('appointments');

    expect(populated?.fullName).toBe('Neha Kulkarni');
    expect(populated?.medicalHistory).toHaveLength(1);
    expect(populated?.medicalHistory[0].isChronic).toBe(true);
    expect(populated?.get('appointments')).toHaveLength(1);
  });

  it('enforces one Patient profile per User account (E11000)', async () => {
    const user = await UserModel.create({
      name: 'Single Profile',
      email: 'single@example.com',
      password: 'hashed-password-1',
    });

    await PatientModel.create({
      userId: user._id,
      age: 40,
      gender: 'prefer-not-to-say',
      phone: '+91 9123456789',
    });

    let dupCode: number | undefined;
    try {
      await PatientModel.create({
        userId: user._id,
        age: 41,
        gender: 'male',
        phone: '+91 9123456780',
      });
    } catch (error) {
      dupCode = (error as { code?: number }).code;
    }

    expect(dupCode).toBe(11000);
  });
});
