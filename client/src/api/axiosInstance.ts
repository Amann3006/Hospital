import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

const CSRF_COOKIE_NAME = 'mediorbit_csrf';
const STATE_CHANGING_METHODS = new Set(['post', 'put', 'patch', 'delete']);
const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * Auth endpoints where a 401 represents bad credentials or the initial
 * anonymous session probe — NOT a mid-session expiration that should trigger
 * global logout callbacks.
 */
const SKIP_UNAUTHORIZED_REDIRECT_PATHS = new Set(['/auth/login', '/auth/register', '/auth/me']);

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Registers a callback invoked when any authenticated API call returns 401.
 * Returns an unsubscribe function so AuthProvider can clean up on unmount.
 */
export function registerUnauthorizedHandler(handler: UnauthorizedHandler): () => void {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Detects requests cancelled via AbortController or Axios cancel tokens
 * so effects and hooks can ignore obsolete responses silently.
 */
export function isAbortError(error: unknown): boolean {
  if (axios.isCancel(error)) return true;
  if (axios.isAxiosError(error) && error.code === 'ERR_CANCELED') return true;
  if (error instanceof DOMException && error.name === 'AbortError') return true;
  if (error instanceof Error && error.name === 'AbortError') return true;
  return false;
}

function resolveBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  return configured && configured.length > 0 ? configured : '/api';
}

export const axiosInstance: AxiosInstance = axios.create({
  baseURL: resolveBaseUrl(),
  timeout: DEFAULT_TIMEOUT_MS,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request interceptor: attach double-submit CSRF header on every state-changing call.
// The JWT itself resides exclusively in an HttpOnly cookie (never readable by JS).
axiosInstance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const method = config.method?.toLowerCase() ?? '';
  if (STATE_CHANGING_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME);
    if (csrfToken) {
      config.headers.set('X-CSRF-Token', csrfToken);
    }
  }
  return config;
});

// Response interceptor: pass through successful responses and handle global 401 session expiry.
axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? '';

    if (status === 401 && unauthorizedHandler) {
      const normalizedPath = requestUrl.split('?')[0];
      if (!SKIP_UNAUTHORIZED_REDIRECT_PATHS.has(normalizedPath)) {
        unauthorizedHandler();
      }
    }

    return Promise.reject(error);
  },
);

export { axiosInstance as apiClient };
