import type { ApiSuccessResponse } from '@/types/api';
import type {
  AdminDashboardData,
  DoctorDashboardData,
  PatientDashboardData,
} from '@/types/dashboard';
import { apiClient } from './api';

export const dashboardService = {
  async getPatientDashboard(): Promise<PatientDashboardData> {
    const { data } =
      await apiClient.get<ApiSuccessResponse<PatientDashboardData>>('/dashboard/patient');
    return data.data;
  },

  async getDoctorDashboard(): Promise<DoctorDashboardData> {
    const { data } =
      await apiClient.get<ApiSuccessResponse<DoctorDashboardData>>('/dashboard/doctor');
    return data.data;
  },

  async getAdminDashboard(): Promise<AdminDashboardData> {
    const { data } =
      await apiClient.get<ApiSuccessResponse<AdminDashboardData>>('/dashboard/admin');
    return data.data;
  },
};
