export interface Doctor {
  _id: string;
  name: string;
  fullName?: string;
  email: string;
  specialization: string;
  department: string;
  qualifications: string[];
  experienceYears: number;
  consultationFee: number;
  bio: string;
  availableDays: string[];
  availableSlots: string[];
  isAvailable: boolean;
}

export interface DoctorAvailability {
  doctorId: string;
  doctorName: string;
  department: string;
  date: string;
  weekday: string;
  availableSlots: string[];
  bookedSlots: string[];
}

export interface CreateDoctorPayload {
  name: string;
  email: string;
  specialization: string;
  department: string;
  qualifications: string[];
  experienceYears: number;
  consultationFee: number;
  bio?: string;
  availableDays?: string[];
  availableSlots?: string[];
  isAvailable?: boolean;
}
