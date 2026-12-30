import { AppointmentModel } from '../models/appointment.model.js';
import { DoctorModel, type IDoctorDocument } from '../models/doctor.model.js';
import { NotFoundError } from '../utils/AppError.js';
import type { ListDoctorsQuery } from '../validators/doctor.validator.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function getWeekdayName(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return WEEKDAYS[utcDate.getUTCDay()] ?? 'Monday';
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listDoctors(query: ListDoctorsQuery): Promise<IDoctorDocument[]> {
  const filter: Record<string, unknown> = {};

  if (query.onlyAvailable !== false) {
    filter.isAvailable = true;
  }

  if (query.department) {
    filter.department = new RegExp(`^${escapeRegex(query.department)}$`, 'i');
  }

  if (query.specialization) {
    filter.specialization = new RegExp(escapeRegex(query.specialization), 'i');
  }

  if (query.search) {
    const safePattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { name: safePattern },
      { specialization: safePattern },
      { department: safePattern },
    ];
  }

  if (query.availableDate) {
    filter.availableDays = getWeekdayName(query.availableDate);
  }

  return DoctorModel.find(filter).sort({ department: 1, name: 1 }).exec();
}

export async function getDoctorById(doctorId: string): Promise<IDoctorDocument> {
  const doctor = await DoctorModel.findById(doctorId).exec();
  if (!doctor) {
    throw new NotFoundError('Doctor not found');
  }
  return doctor;
}

export async function getDoctorAvailability(
  doctorId: string,
  dateStr: string,
): Promise<{
  doctorId: string;
  doctorName: string;
  department: string;
  date: string;
  weekday: string;
  availableSlots: string[];
  bookedSlots: string[];
}> {
  const doctor = await getDoctorById(doctorId);
  const weekday = getWeekdayName(dateStr);

  if (!doctor.isAvailable || !doctor.availableDays.includes(weekday)) {
    return {
      doctorId: String(doctor._id),
      doctorName: doctor.name,
      department: doctor.department,
      date: dateStr,
      weekday,
      availableSlots: [],
      bookedSlots: [],
    };
  }

  const activeBookings = await AppointmentModel.find({
    doctor: doctor._id,
    appointmentDate: dateStr,
    status: { $in: ['scheduled', 'confirmed'] },
  })
    .select('timeSlot')
    .lean();

  const bookedSet = new Set(activeBookings.map((booking) => booking.timeSlot));
  const bookedSlots = doctor.availableSlots.filter((slot) => bookedSet.has(slot));
  const availableSlots = doctor.availableSlots.filter((slot) => !bookedSet.has(slot));

  return {
    doctorId: String(doctor._id),
    doctorName: doctor.name,
    department: doctor.department,
    date: dateStr,
    weekday,
    availableSlots,
    bookedSlots,
  };
}
