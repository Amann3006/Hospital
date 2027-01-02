import { createContext } from 'react';
import type { ListAppointmentsParams } from '@/services/appointmentService';
import type {
  Appointment,
  AppointmentStatus,
  CreateAppointmentPayload,
  UpdateAppointmentPayload,
} from '@/types/appointment';
import type { ClassifiedApiError } from '@/utils/errors';

export interface AppointmentContextValue {
  appointments: Appointment[];
  loading: boolean;
  isRefreshing: boolean;
  error: ClassifiedApiError | null;
  mutationVersion: number;
  fetchAppointments: (
    params?: ListAppointmentsParams,
    options?: { background?: boolean },
  ) => Promise<Appointment[]>;
  hydrateAppointments: (items: Appointment[]) => void;
  createAppointment: (payload: CreateAppointmentPayload) => Promise<Appointment>;
  cancelAppointment: (appointmentId: string, notes?: string) => Promise<Appointment>;
  rescheduleAppointment: (
    appointmentId: string,
    payload: Pick<UpdateAppointmentPayload, 'appointmentDate' | 'timeSlot' | 'reason' | 'notes'>,
  ) => Promise<Appointment>;
  updateAppointmentStatus: (
    appointmentId: string,
    status: AppointmentStatus,
  ) => Promise<Appointment>;
  clearError: () => void;
}

export const AppointmentContext = createContext<AppointmentContextValue | null>(null);
