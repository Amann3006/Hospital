import axios from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export function extractApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const serverError = error.response?.data?.error;
    if (serverError?.details && serverError.details.length > 0) {
      return `${serverError.message}: ${serverError.details[0].message}`;
    }
    if (serverError?.message) {
      return serverError.message;
    }
    if (error.message === 'Network Error') {
      return 'Unable to reach the server. Please verify the backend is running.';
    }
    return error.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
