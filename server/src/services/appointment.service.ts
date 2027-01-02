import {
  AppointmentModel,
  type AppointmentStatus,
  type IAppointmentDocument,
} from '../models/appointment.model.js';
import { DoctorModel } from '../models/doctor.model.js';
import { UserModel } from '../models/user.model.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../utils/AppError.js';
import type { AuthenticatedUser } from '../utils/token.js';
import type {
  CreateAppointmentInput,
  ListAppointmentsQuery,
  UpdateAppointmentInput,
} from '../validators/appointment.validator.js';
import { getWeekdayName } from './doctor.service.js';

async function ensureCanAccessAppointment(
  appointment: IAppointmentDocument,
  caller: AuthenticatedUser,
): Promise<void> {
  if (caller.role === 'admin') {
    return;
  }

  if (caller.role === 'doctor') {
    const doctorProfile = await DoctorModel.findOne({ userId: caller.sub }).select('_id').lean();
    const apptDoctorId =
      appointment.doctor && typeof appointment.doctor === 'object' && '_id' in appointment.doctor
        ? String((appointment.doctor as { _id: unknown })._id)
        : String(appointment.doctor);

    if (!doctorProfile || String(doctorProfile._id) !== apptDoctorId) {
      throw new ForbiddenError('Doctors can only access appointments assigned to them');
    }
    return;
  }

  if (String(appointment.patient) !== caller.sub) {
    throw new ForbiddenError('You do not have permission to access this appointment');
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
}

export async function listAppointmentsForCaller(
  caller: AuthenticatedUser,
  query: ListAppointmentsQuery,
): Promise<IAppointmentDocument[]> {
  const filter: Record<string, unknown> = {};

  if (query.status) {
    filter.status = query.status;
  }
  if (query.date) {
    filter.appointmentDate = query.date;
  }

  if (caller.role === 'patient') {
    filter.patient = caller.sub;
    return AppointmentModel.find(filter)
      .populate('doctor', 'name specialization department consultationFee experienceYears')
      .sort({ appointmentDate: 1, timeSlot: 1 })
      .exec();
  }

  if (caller.role === 'doctor') {
    const doctorProfile = await DoctorModel.findOne({ userId: caller.sub }).select('_id').lean();
    if (!doctorProfile) {
      throw new NotFoundError('No doctor profile linked to this account');
    }
    filter.doctor = doctorProfile._id;
    return AppointmentModel.find(filter)
      .populate('patient', 'name email phone')
      .populate('doctor', 'name specialization department consultationFee experienceYears')
      .sort({ appointmentDate: 1, timeSlot: 1 })
      .exec();
  }

  // Admin: system-wide visibility
  return AppointmentModel.find(filter)
    .populate('patient', 'name email phone')
    .populate('doctor', 'name specialization department consultationFee experienceYears')
    .sort({ appointmentDate: -1, timeSlot: 1 })
    .exec();
}

export async function createAppointment(
  patientId: string,
  input: CreateAppointmentInput,
): Promise<IAppointmentDocument> {
  const doctor = await DoctorModel.findById(input.doctorId).exec();
  if (!doctor) {
    throw new NotFoundError('Doctor not found');
  }

  if (!doctor.isAvailable) {
    throw new ConflictError('This doctor is currently unavailable for appointments');
  }

  const weekday = getWeekdayName(input.appointmentDate);
  if (!doctor.availableDays.includes(weekday)) {
    throw new ConflictError(
      `Dr. ${doctor.name} is not available on ${weekday}s (${input.appointmentDate})`,
    );
  }

  if (!doctor.availableSlots.includes(input.timeSlot)) {
    throw new BadRequestError(`Time slot ${input.timeSlot} is not offered by this doctor`, {
      availableSlots: doctor.availableSlots,
    });
  }

  const existingSlot = await AppointmentModel.findOne({
    doctor: doctor._id,
    appointmentDate: input.appointmentDate,
    timeSlot: input.timeSlot,
    status: { $in: ['scheduled', 'confirmed'] },
  }).lean();

  if (existingSlot) {
    throw new ConflictError(
      `Time slot ${input.timeSlot} on ${input.appointmentDate} is already booked`,
    );
  }

  if (input.patientPhone) {
    await UserModel.findByIdAndUpdate(patientId, { phone: input.patientPhone }).exec();
  }

  try {
    const created = await AppointmentModel.create({
      patient: patientId,
      doctor: doctor._id,
      department: doctor.department,
      appointmentDate: input.appointmentDate,
      timeSlot: input.timeSlot,
      reason: input.reason,
      notes: input.notes,
      status: 'scheduled',
    });

    return created.populate('doctor', 'name specialization department consultationFee');
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ConflictError(
        `Time slot ${input.timeSlot} on ${input.appointmentDate} was just booked by another patient`,
      );
    }
    throw error;
  }
}

export async function getAppointmentById(
  appointmentId: string,
  caller: AuthenticatedUser,
): Promise<IAppointmentDocument> {
  const appointment = await AppointmentModel.findById(appointmentId)
    .populate('doctor', 'name specialization department consultationFee')
    .exec();

  if (!appointment) {
    throw new NotFoundError('Appointment not found');
  }

  await ensureCanAccessAppointment(appointment, caller);
  return appointment;
}

export async function updateAppointment(
  appointmentId: string,
  caller: AuthenticatedUser,
  input: UpdateAppointmentInput,
): Promise<IAppointmentDocument> {
  const appointment = await AppointmentModel.findById(appointmentId).exec();
  if (!appointment) {
    throw new NotFoundError('Appointment not found');
  }

  await ensureCanAccessAppointment(appointment, caller);

  if (appointment.status === 'cancelled' || appointment.status === 'completed') {
    throw new ConflictError(`Cannot modify an appointment that is already ${appointment.status}`);
  }

  if (input.status && input.status !== 'cancelled' && caller.role === 'patient') {
    throw new ForbiddenError('Only doctors or admins can confirm or complete appointments');
  }

  const nextDate = input.appointmentDate ?? appointment.appointmentDate;
  const nextSlot = input.timeSlot ?? appointment.timeSlot;
  const slotChanged = nextDate !== appointment.appointmentDate || nextSlot !== appointment.timeSlot;

  if (slotChanged) {
    const doctor = await DoctorModel.findById(appointment.doctor).exec();
    if (!doctor) {
      throw new NotFoundError('Assigned doctor not found');
    }

    const weekday = getWeekdayName(nextDate);
    if (!doctor.availableDays.includes(weekday)) {
      throw new ConflictError(`Doctor is not available on ${weekday}s (${nextDate})`);
    }

    if (!doctor.availableSlots.includes(nextSlot)) {
      throw new BadRequestError(`Time slot ${nextSlot} is not offered by this doctor`, {
        availableSlots: doctor.availableSlots,
      });
    }

    const conflict = await AppointmentModel.findOne({
      _id: { $ne: appointment._id },
      doctor: appointment.doctor,
      appointmentDate: nextDate,
      timeSlot: nextSlot,
      status: { $in: ['scheduled', 'confirmed'] },
    }).lean();

    if (conflict) {
      throw new ConflictError(`Time slot ${nextSlot} on ${nextDate} is already booked`);
    }

    appointment.appointmentDate = nextDate;
    appointment.timeSlot = nextSlot;
  }

  if (input.reason !== undefined) appointment.reason = input.reason;
  if (input.notes !== undefined) appointment.notes = input.notes;
  if (input.status !== undefined) appointment.status = input.status as AppointmentStatus;

  try {
    await appointment.save();
    return appointment.populate('doctor', 'name specialization department consultationFee');
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ConflictError(`Time slot ${nextSlot} on ${nextDate} is already booked`);
    }
    throw error;
  }
}

export async function cancelAppointment(
  appointmentId: string,
  caller: AuthenticatedUser,
  notes?: string,
): Promise<IAppointmentDocument> {
  const appointment = await AppointmentModel.findById(appointmentId).exec();
  if (!appointment) {
    throw new NotFoundError('Appointment not found');
  }

  await ensureCanAccessAppointment(appointment, caller);

  if (appointment.status === 'cancelled') {
    throw new ConflictError('Appointment is already cancelled');
  }

  if (appointment.status === 'completed') {
    throw new ConflictError('Completed appointments cannot be cancelled');
  }

  appointment.status = 'cancelled';
  if (notes) {
    appointment.notes = notes;
  }

  await appointment.save();
  return appointment.populate('doctor', 'name specialization department consultationFee');
}
