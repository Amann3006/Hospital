import type { Appointment, AppointmentStatus } from './appointment';
import type { AuthUser } from './auth';
import type { Doctor } from './doctor';

export interface ActivityEvent {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: AppointmentStatus;
}

export type StatusCounts = Record<AppointmentStatus, number>;

export interface PatientProfileSummary {
  _id: string;
  userId: string | { _id: string; name: string; email: string; createdAt?: string };
  age: number;
  gender: string;
  phone: string;
  bloodGroup?: string;
  medicalHistory?: { condition: string; diagnosedYear?: number; isChronic: boolean }[];
}

export interface PatientDashboardData {
  user: AuthUser;
  profile: PatientProfileSummary | null;
  stats: {
    total: number;
    upcoming: number;
    completed: number;
    cancelled: number;
    availableDoctors: number;
  };
  countsByStatus: StatusCounts;
  appointments: Appointment[];
  doctors: Doctor[];
  recentActivity: ActivityEvent[];
}

export interface DoctorDashboardData {
  doctor: Doctor;
  today: string;
  stats: {
    todayCount: number;
    upcoming: number;
    completed: number;
    cancelled: number;
    totalPatients: number;
  };
  countsByStatus: StatusCounts;
  todaySchedule: Appointment[];
  appointments: Appointment[];
  recentActivity: ActivityEvent[];
}

export interface DepartmentStat {
  department: string;
  doctors: number;
  totalAppointments: number;
  active: number;
  completed: number;
}

export interface AdminDashboardData {
  stats: {
    totalPatients: number;
    totalDoctors: number;
    availableDoctors: number;
    totalAppointments: number;
    activeAppointments: number;
    completedAppointments: number;
    departments: number;
  };
  countsByStatus: StatusCounts;
  departments: DepartmentStat[];
  doctors: Doctor[];
  patients: PatientProfileSummary[];
  appointments: Appointment[];
  recentActivity: ActivityEvent[];
}
