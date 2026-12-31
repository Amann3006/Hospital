export type AppointmentStatus = 'scheduled' | 'confirmed' | 'completed' | 'cancelled';

export interface AppointmentDoctorRef {
  _id: string;
  name: string;
  specialization: string;
  department: string;
  consultationFee: number;
}

export interface AppointmentPatientRef {
  _id: string;
  name: string;
  email: string;
  phone?: string;
}

export interface Appointment {
  _id: string;
  patient: string | AppointmentPatientRef;
  doctor: string | AppointmentDoctorRef;
  department: string;
  appointmentDate: string;
  timeSlot: string;
  formattedDate?: string;
  dateTimeLabel?: string;
  reason: string;
  notes?: string;
  status: AppointmentStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateAppointmentPayload {
  doctorId: string;
  appointmentDate: string;
  timeSlot: string;
  reason: string;
  notes?: string;
}

export interface UpdateAppointmentPayload {
  appointmentDate?: string;
  timeSlot?: string;
  reason?: string;
  notes?: string;
  status?: AppointmentStatus;
}
