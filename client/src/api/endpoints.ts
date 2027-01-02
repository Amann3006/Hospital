/**
 * Centralized API endpoint definitions.
 * All paths are relative to the Axios instance baseURL (`/api` in dev via Vite proxy
 * and same-origin in production). Never hardcode `http://localhost:...` here.
 */
export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  DASHBOARD: {
    PATIENT: '/dashboard/patient',
    DOCTOR: '/dashboard/doctor',
    ADMIN: '/dashboard/admin',
  },
  APPOINTMENTS: {
    BASE: '/appointments',
    BY_ID: (appointmentId: string) => `/appointments/${appointmentId}`,
    CANCEL: (appointmentId: string) => `/appointments/${appointmentId}/cancel`,
  },
  DOCTORS: {
    BASE: '/doctors',
    BY_ID: (doctorId: string) => `/doctors/${doctorId}`,
    AVAILABILITY: (doctorId: string) => `/doctors/${doctorId}/availability`,
    MY_AVAILABILITY: '/doctors/me/availability',
  },
  PATIENTS: {
    ME: '/patients/me',
    APPOINTMENTS: (patientId: string) => `/patients/${patientId}/appointments`,
  },
  HEALTH: '/health',
} as const;
