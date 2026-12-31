import type { ApiSuccessResponse } from '@/types/api';
import type { CreateDoctorPayload, Doctor, DoctorAvailability } from '@/types/doctor';
import { apiClient } from './api';

export const doctorService = {
  async list(params?: {
    search?: string;
    department?: string;
    onlyAvailable?: boolean;
  }): Promise<Doctor[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ doctors: Doctor[] }>>('/doctors', {
      params,
    });
    return data.data.doctors;
  },

  async getAvailability(doctorId: string, date: string): Promise<DoctorAvailability> {
    const { data } = await apiClient.get<ApiSuccessResponse<DoctorAvailability>>(
      `/doctors/${doctorId}/availability`,
      { params: { date } },
    );
    return data.data;
  },

  async create(payload: CreateDoctorPayload): Promise<Doctor> {
    const { data } = await apiClient.post<ApiSuccessResponse<{ doctor: Doctor }>>(
      '/doctors',
      payload,
    );
    return data.data.doctor;
  },

  async update(
    doctorId: string,
    payload: Partial<Pick<Doctor, 'isAvailable' | 'consultationFee' | 'department'>>,
  ): Promise<Doctor> {
    const { data } = await apiClient.patch<ApiSuccessResponse<{ doctor: Doctor }>>(
      `/doctors/${doctorId}`,
      payload,
    );
    return data.data.doctor;
  },

  async updateMyAvailability(payload: {
    availableDays?: string[];
    availableSlots?: string[];
    isAvailable?: boolean;
  }): Promise<Doctor> {
    const { data } = await apiClient.patch<ApiSuccessResponse<{ doctor: Doctor }>>(
      '/doctors/me/availability',
      payload,
    );
    return data.data.doctor;
  },
};
