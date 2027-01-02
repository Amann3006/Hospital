import { axiosInstance } from '@/api/axiosInstance';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { ApiSuccessResponse } from '@/types/api';
import type {
  AdminDashboardData,
  DoctorDashboardData,
  PatientDashboardData,
} from '@/types/dashboard';

export const dashboardService = {
  async getPatientDashboard(signal?: AbortSignal): Promise<PatientDashboardData> {
    const { data } = await axiosInstance.get<ApiSuccessResponse<PatientDashboardData>>(
      API_ENDPOINTS.DASHBOARD.PATIENT,
      { signal },
    );
    return data.data;
  },

  async getDoctorDashboard(signal?: AbortSignal): Promise<DoctorDashboardData> {
    const { data } = await axiosInstance.get<ApiSuccessResponse<DoctorDashboardData>>(
      API_ENDPOINTS.DASHBOARD.DOCTOR,
      { signal },
    );
    return data.data;
  },

  async getAdminDashboard(signal?: AbortSignal): Promise<AdminDashboardData> {
    const { data } = await axiosInstance.get<ApiSuccessResponse<AdminDashboardData>>(
      API_ENDPOINTS.DASHBOARD.ADMIN,
      { signal },
    );
    return data.data;
  },
};
