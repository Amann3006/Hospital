import type { ApiSuccessResponse } from '@/types/api';
import type { AuthResult, AuthUser, LoginPayload, RegisterPayload } from '@/types/auth';
import { apiClient } from './api';

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthUser> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthResult>>(
      '/auth/register',
      payload,
    );
    return data.data.user;
  },

  async login(payload: LoginPayload): Promise<AuthUser> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthResult>>('/auth/login', payload);
    return data.data.user;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  async getCurrentUser(): Promise<AuthUser> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ user: AuthUser }>>('/auth/me');
    return data.data.user;
  },
};
