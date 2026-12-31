import type { ApiSuccessResponse } from '@/types/api';
import type {
  Appointment,
  CreateAppointmentPayload,
  UpdateAppointmentPayload,
} from '@/types/appointment';
import { apiClient } from './api';

export const appointmentService = {
  async create(payload: CreateAppointmentPayload): Promise<Appointment> {
    const { data } = await apiClient.post<ApiSuccessResponse<{ appointment: Appointment }>>(
      '/appointments',
      payload,
    );
    return data.data.appointment;
  },

  async update(appointmentId: string, payload: UpdateAppointmentPayload): Promise<Appointment> {
    const { data } = await apiClient.patch<ApiSuccessResponse<{ appointment: Appointment }>>(
      `/appointments/${appointmentId}`,
      payload,
    );
    return data.data.appointment;
  },

  async cancel(appointmentId: string, notes?: string): Promise<Appointment> {
    const { data } = await apiClient.patch<ApiSuccessResponse<{ appointment: Appointment }>>(
      `/appointments/${appointmentId}/cancel`,
      notes ? { notes } : {},
    );
    return data.data.appointment;
  },
};
