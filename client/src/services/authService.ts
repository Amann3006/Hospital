import { axiosInstance } from '@/api/axiosInstance';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { ApiSuccessResponse } from '@/types/api';
import type { AuthResult, AuthUser, LoginPayload, RegisterPayload } from '@/types/auth';

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthUser> {
    const { data } = await axiosInstance.post<ApiSuccessResponse<AuthResult>>(
      API_ENDPOINTS.AUTH.REGISTER,
      payload,
    );
    return data.data.user;
  },

  async login(payload: LoginPayload): Promise<AuthUser> {
    const { data } = await axiosInstance.post<ApiSuccessResponse<AuthResult>>(
      API_ENDPOINTS.AUTH.LOGIN,
      payload,
    );
    return data.data.user;
  },

  async logout(): Promise<void> {
    await axiosInstance.post(API_ENDPOINTS.AUTH.LOGOUT);
  },

  async getCurrentUser(signal?: AbortSignal): Promise<AuthUser> {
    const { data } = await axiosInstance.get<ApiSuccessResponse<{ user: AuthUser }>>(
      API_ENDPOINTS.AUTH.ME,
      { signal },
    );
    return data.data.user;
  },
};
