import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { AppointmentModel } from '../src/models/appointment.model.js';
import { PatientModel } from '../src/models/patient.model.js';
import { UserModel } from '../src/models/user.model.js';

describe('User Mongoose Schema (user.model.ts)', () => {
  it('saves a valid user, lowercases/trims email, hides password in JSON, and sets timestamps', async () => {
    const user = await UserModel.create({
      name: '  Maya Krishnan  ',
      email: '  MAYA@Example.COM  ',
      password: 'hashed-password-placeholder',
      phone: '+91 9876543210',
      dateOfBirth: '1994-07-15',
    });

    expect(user.name).toBe('Maya Krishnan');
    expect(user.email).toBe('maya@example.com');
    expect(user.role).toBe('patient');
    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.updatedAt).toBeInstanceOf(Date);

    const json = user.toJSON() as Record<string, unknown>;
    expect(json.password).toBeUndefined();
    expect(json.__v).toBeUndefined();

    // password has select: false by default
    const reloaded = await UserModel.findById(user._id);
    expect(reloaded?.password).toBeUndefined();
  });

  it('rejects missing required fields, bad email, invalid enum role, and impossible DOB', async () => {
    const invalid = new UserModel({
      name: 'A',
      email: 'not-an-email',
      role: 'superadmin',
      dateOfBirth: '2026-02-30',
    });

    await expect(invalid.validate()).rejects.toThrow(mongoose.Error.ValidationError);

    try {
      await invalid.validate();
    } catch (error) {
      const err = error as mongoose.Error.ValidationError;
      expect(err.errors.name).toBeDefined();
      expect(err.errors.email).toBeDefined();
      expect(err.errors.password).toBeDefined();
      expect(err.errors.role).toBeDefined();
      expect(err.errors.dateOfBirth).toBeDefined();
    }
  });

  it('enforces unique email via MongoDB unique index (E11000)', async () => {
    await UserModel.create({
      name: 'Duplicate One',
      email: 'dup@example.com',
      password: 'hashed-password-1',
    });

    let caughtCode: number | undefined;
    try {
      await UserModel.create({
        name: 'Duplicate Two',
        email: 'DUP@example.com',
        password: 'hashed-password-2',
      });
    } catch (error) {
      caughtCode = (error as { code?: number }).code;
    }

    expect(caughtCode).toBe(11000);
  });

  it('populates virtual patientProfile and appointments relationships', async () => {
    const user = await UserModel.create({
      name: 'Rohan Das',
      email: 'rohan@example.com',
      password: 'hashed-password-1',
    });

    await PatientModel.create({
      userId: user._id,
      age: 31,
      gender: 'male',
      phone: '+91 9000011111',
    });

    await AppointmentModel.create({
      patient: user._id,
      doctor: new mongoose.Types.ObjectId(),
      department: 'Cardiology',
      appointmentDate: '2027-01-04',
      timeSlot: '09:00',
      reason: 'Routine checkup',
    });

    const populated = await UserModel.findById(user._id)
      .populate('patientProfile')
      .populate('appointments');

    expect(populated?.get('patientProfile')?.age).toBe(31);
    expect(populated?.get('appointments')).toHaveLength(1);
  });
});
