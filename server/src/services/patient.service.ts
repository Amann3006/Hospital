import { AppointmentModel, type IAppointmentDocument } from '../models/appointment.model.js';
import { UserModel } from '../models/user.model.js';
import { ForbiddenError, NotFoundError } from '../utils/AppError.js';
import type { AuthenticatedUser } from '../utils/token.js';
import type { PatientAppointmentsQuery } from '../validators/patient.validator.js';

export async function getPatientProfile(patientId: string) {
  const patient = await UserModel.findById(patientId).lean();
  if (!patient) {
    throw new NotFoundError('Patient not found');
  }
  return {
    id: String(patient._id),
    name: patient.name,
    email: patient.email,
    role: patient.role,
    ...(patient.phone ? { phone: patient.phone } : {}),
    ...(patient.dateOfBirth ? { dateOfBirth: patient.dateOfBirth } : {}),
    createdAt: patient.createdAt,
  };
}

export async function getPatientAppointments(
  patientId: string,
  caller: AuthenticatedUser,
  query: PatientAppointmentsQuery,
): Promise<IAppointmentDocument[]> {
  if (caller.role !== 'admin' && caller.sub !== patientId) {
    throw new ForbiddenError('You can only view your own appointments');
  }

  const patientExists = await UserModel.exists({ _id: patientId });
  if (!patientExists) {
    throw new NotFoundError('Patient not found');
  }

  const filter: Record<string, unknown> = { patient: patientId };
  if (query.status) {
    filter.status = query.status;
  }

  return AppointmentModel.find(filter)
    .populate('doctor', 'name specialization department consultationFee')
    .sort({ appointmentDate: 1, timeSlot: 1 })
    .exec();
}
