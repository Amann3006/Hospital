// Re-export the centralized Axios instance to preserve backwards compatibility
// for any imports pointing at `@/services/api`.
export { apiClient, axiosInstance, isAbortError, registerUnauthorizedHandler } from '@/api/axiosInstance';
