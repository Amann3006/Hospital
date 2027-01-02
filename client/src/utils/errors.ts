import axios from 'axios';
import { isAbortError } from '@/api/axiosInstance';
import type { ApiErrorResponse } from '@/types/api';

export type ApiErrorKind =
  | 'cancelled'
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'validation'
  | 'rate_limited'
  | 'server'
  | 'unknown';

export interface ClassifiedApiError {
  kind: ApiErrorKind;
  message: string;
  status?: number;
  code?: string;
  retryable: boolean;
}

export function classifyApiError(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): ClassifiedApiError {
  if (isAbortError(error)) {
    return {
      kind: 'cancelled',
      message: 'Request was cancelled.',
      code: 'ERR_CANCELED',
      retryable: false,
    };
  }

  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const status = error.response?.status;
    const serverError = error.response?.data?.error;
    const detailText =
      serverError?.details && serverError.details.length > 0
        ? `${serverError.message}: ${serverError.details[0].message}`
        : undefined;

    if (error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('timeout')) {
      return {
        kind: 'timeout',
        message: 'The request timed out. Please check your connection and try again.',
        code: error.code,
        retryable: true,
      };
    }

    if (!error.response) {
      return {
        kind: 'network',
        message: 'Unable to reach the server. Please verify the backend is running.',
        code: error.code ?? 'NETWORK_ERROR',
        retryable: true,
      };
    }

    const message = detailText || serverError?.message || error.message || fallback;

    if (status === 401) {
      return {
        kind: 'unauthorized',
        message: serverError?.message || 'Your session has expired. Please sign in again.',
        status,
        code: serverError?.code,
        retryable: false,
      };
    }

    if (status === 403) {
      return {
        kind: 'forbidden',
        message: serverError?.message || 'You do not have permission to perform this action.',
        status,
        code: serverError?.code,
        retryable: false,
      };
    }

    if (status === 404) {
      return {
        kind: 'not_found',
        message: serverError?.message || 'The requested resource was not found.',
        status,
        code: serverError?.code,
        retryable: false,
      };
    }

    if (status === 409) {
      return {
        kind: 'conflict',
        message,
        status,
        code: serverError?.code,
        retryable: false,
      };
    }

    if (status === 429) {
      return {
        kind: 'rate_limited',
        message: serverError?.message || 'Too many requests. Please wait a moment and retry.',
        status,
        code: serverError?.code,
        retryable: true,
      };
    }

    if (status !== undefined && status >= 400 && status < 500) {
      return {
        kind: 'validation',
        message,
        status,
        code: serverError?.code,
        retryable: false,
      };
    }

    if (status !== undefined && status >= 500) {
      return {
        kind: 'server',
        message:
          serverError?.message || 'The server encountered an error. Please try again shortly.',
        status,
        code: serverError?.code,
        retryable: true,
      };
    }

    return {
      kind: 'unknown',
      message,
      status,
      code: serverError?.code,
      retryable: true,
    };
  }

  if (error instanceof Error) {
    return {
      kind: 'unknown',
      message: error.message || fallback,
      retryable: true,
    };
  }

  return {
    kind: 'unknown',
    message: fallback,
    retryable: true,
  };
}

export function extractApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  return classifyApiError(error, fallback).message;
}
