import { axiosInstance } from '@/api/axiosInstance';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { ApiSuccessResponse } from '@/types/api';
import type {
  Appointment,
  AppointmentStatus,
  CreateAppointmentPayload,
  UpdateAppointmentPayload,
} from '@/types/appointment';

export interface ListAppointmentsParams {
  status?: AppointmentStatus;
  date?: string;
}

export const appointmentService = {
  async list(params?: ListAppointmentsParams, signal?: AbortSignal): Promise<Appointment[]> {
    const { data } = await axiosInstance.get<ApiSuccessResponse<{ appointments: Appointment[] }>>(
      API_ENDPOINTS.APPOINTMENTS.BASE,
      { params, signal },
    );
    return data.data.appointments;
  },

  async getById(appointmentId: string, signal?: AbortSignal): Promise<Appointment> {
    const { data } = await axiosInstance.get<ApiSuccessResponse<{ appointment: Appointment }>>(
      API_ENDPOINTS.APPOINTMENTS.BY_ID(appointmentId),
      { signal },
    );
    return data.data.appointment;
  },

  async create(payload: CreateAppointmentPayload): Promise<Appointment> {
    const { data } = await axiosInstance.post<ApiSuccessResponse<{ appointment: Appointment }>>(
      API_ENDPOINTS.APPOINTMENTS.BASE,
      payload,
    );
    return data.data.appointment;
  },

  async update(appointmentId: string, payload: UpdateAppointmentPayload): Promise<Appointment> {
    const { data } = await axiosInstance.patch<ApiSuccessResponse<{ appointment: Appointment }>>(
      API_ENDPOINTS.APPOINTMENTS.BY_ID(appointmentId),
      payload,
    );
    return data.data.appointment;
  },

  async cancel(appointmentId: string, notes?: string): Promise<Appointment> {
    const { data } = await axiosInstance.patch<ApiSuccessResponse<{ appointment: Appointment }>>(
      API_ENDPOINTS.APPOINTMENTS.CANCEL(appointmentId),
      notes ? { notes } : {},
    );
    return data.data.appointment;
  },
};
