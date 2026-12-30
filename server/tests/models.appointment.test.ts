import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { AppointmentModel } from '../src/models/appointment.model.js';
import { DoctorModel } from '../src/models/doctor.model.js';
import { UserModel } from '../src/models/user.model.js';

describe('Appointment Mongoose Schema (appointment.model.ts)', () => {
  it('rejects impossible calendar dates, bad time slots, invalid status, and bad ObjectIds', async () => {
    const bad = new AppointmentModel({
      patient: 'invalid-patient-id',
      doctor: 'invalid-doctor-id',
      department: 'C',
      appointmentDate: '2026-02-30',
      timeSlot: '99:00',
      reason: 'Hi',
      status: 'pending-approval',
    });

    try {
      await bad.validate();
      expect.unreachable('Expected validation failure');
    } catch (error) {
      const err = error as mongoose.Error.ValidationError;
      expect(err.errors.patient).toBeDefined();
      expect(err.errors.doctor).toBeDefined();
      expect(err.errors.department).toBeDefined();
      expect(err.errors.appointmentDate).toBeDefined();
      expect(err.errors.timeSlot).toBeDefined();
      expect(err.errors.reason).toBeDefined();
      expect(err.errors.status).toBeDefined();
    }
  });

  it('exposes formattedDate, dateTimeLabel, isActive virtuals and populates references', async () => {
    const patient = await UserModel.create({
      name: 'Siddharth Joshi',
      email: 'sid@example.com',
      password: 'hashed-password-1',
    });
    const doctor = await DoctorModel.create({
      name: 'Dr. Ritu Verma',
      email: 'ritu.verma@mediorbit.dev',
      specialization: 'Orthopedics',
      department: 'Orthopedics',
      experienceYears: 10,
      consultationFee: 1100,
    });

    const appt = await AppointmentModel.create({
      patient: patient._id,
      doctor: doctor._id,
      department: 'Orthopedics',
      appointmentDate: '2027-01-04',
      timeSlot: '09:30',
      reason: 'Knee pain consultation',
    });

    expect(appt.formattedDate).toBe('Mon, Jan 4, 2027');
    expect(appt.dateTimeLabel).toBe('2027-01-04 at 09:30');
    expect(appt.isActive).toBe(true);

    const populated = await AppointmentModel.findById(appt._id)
      .populate('patient', 'name email')
      .populate('doctor', 'name specialization department');

    const json = populated?.toJSON() as Record<string, unknown>;
    expect(json.formattedDate).toBe('Mon, Jan 4, 2027');
    expect((json.patient as { name: string }).name).toBe('Siddharth Joshi');
    expect((json.doctor as { specialization: string }).specialization).toBe('Orthopedics');
  });

  it('prevents duplicate active bookings via partial unique index but allows rebooking after cancel', async () => {
    const doctorId = new mongoose.Types.ObjectId();

    const first = await AppointmentModel.create({
      patient: new mongoose.Types.ObjectId(),
      doctor: doctorId,
      department: 'Cardiology',
      appointmentDate: '2027-01-04',
      timeSlot: '10:00',
      reason: 'First booking',
    });

    let dupCode: number | undefined;
    try {
      await AppointmentModel.create({
        patient: new mongoose.Types.ObjectId(),
        doctor: doctorId,
        department: 'Cardiology',
        appointmentDate: '2027-01-04',
        timeSlot: '10:00',
        reason: 'Duplicate active booking',
      });
    } catch (error) {
      dupCode = (error as { code?: number }).code;
    }
    expect(dupCode).toBe(11000);

    first.status = 'cancelled';
    await first.save();
    expect(first.isActive).toBe(false);

    const rebooked = await AppointmentModel.create({
      patient: new mongoose.Types.ObjectId(),
      doctor: doctorId,
      department: 'Cardiology',
      appointmentDate: '2027-01-04',
      timeSlot: '10:00',
      reason: 'Rebooked cancelled slot',
    });
    expect(rebooked.status).toBe('scheduled');
  });
});
