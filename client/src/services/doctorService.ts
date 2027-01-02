import { axiosInstance } from '@/api/axiosInstance';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { ApiSuccessResponse } from '@/types/api';
import type { CreateDoctorPayload, Doctor, DoctorAvailability } from '@/types/doctor';

export interface ListDoctorsParams {
  search?: string;
  department?: string;
  specialization?: string;
  availableDate?: string;
  onlyAvailable?: boolean;
}

export const doctorService = {
  async list(params?: ListDoctorsParams, signal?: AbortSignal): Promise<Doctor[]> {
    const { data } = await axiosInstance.get<ApiSuccessResponse<{ doctors: Doctor[] }>>(
      API_ENDPOINTS.DOCTORS.BASE,
      { params, signal },
    );
    return data.data.doctors;
  },

  async getById(doctorId: string, signal?: AbortSignal): Promise<Doctor> {
    const { data } = await axiosInstance.get<ApiSuccessResponse<{ doctor: Doctor }>>(
      API_ENDPOINTS.DOCTORS.BY_ID(doctorId),
      { signal },
    );
    return data.data.doctor;
  },

  async getAvailability(
    doctorId: string,
    date: string,
    signal?: AbortSignal,
  ): Promise<DoctorAvailability> {
    const { data } = await axiosInstance.get<ApiSuccessResponse<DoctorAvailability>>(
      API_ENDPOINTS.DOCTORS.AVAILABILITY(doctorId),
      { params: { date }, signal },
    );
    return data.data;
  },

  async create(payload: CreateDoctorPayload): Promise<Doctor> {
    const { data } = await axiosInstance.post<ApiSuccessResponse<{ doctor: Doctor }>>(
      API_ENDPOINTS.DOCTORS.BASE,
      payload,
    );
    return data.data.doctor;
  },

  async update(
    doctorId: string,
    payload: Partial<Pick<Doctor, 'isAvailable' | 'consultationFee' | 'department'>>,
  ): Promise<Doctor> {
    const { data } = await axiosInstance.patch<ApiSuccessResponse<{ doctor: Doctor }>>(
      API_ENDPOINTS.DOCTORS.BY_ID(doctorId),
      payload,
    );
    return data.data.doctor;
  },

  async updateMyAvailability(payload: {
    availableDays?: string[];
    availableSlots?: string[];
    isAvailable?: boolean;
  }): Promise<Doctor> {
    const { data } = await axiosInstance.patch<ApiSuccessResponse<{ doctor: Doctor }>>(
      API_ENDPOINTS.DOCTORS.MY_AVAILABILITY,
      payload,
    );
    return data.data.doctor;
  },
};
