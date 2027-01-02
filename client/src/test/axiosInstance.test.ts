import axios, { AxiosError, AxiosHeaders } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axiosInstance, isAbortError, registerUnauthorizedHandler } from '@/api/axiosInstance';
import { classifyApiError, extractApiErrorMessage } from '@/utils/errors';

function makeAxiosError(status: number | undefined, code: string, serverMessage?: string) {
  const config = { headers: new AxiosHeaders(), url: '/appointments' };
  const err = new AxiosError(serverMessage ?? 'Request failed', code, config);
  if (status !== undefined) {
    err.response = {
      status,
      statusText: String(status),
      headers: {},
      config,
      data: serverMessage ? { success: false, error: { code, message: serverMessage } } : {},
    };
  }
  return err;
}

describe('axiosInstance & error classification', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.cookie = 'mediorbit_csrf=; max-age=0; path=/';
  });

  it('uses relative /api baseURL, withCredentials, and a request timeout', () => {
    expect(axiosInstance.defaults.baseURL).toBe('/api');
    expect(axiosInstance.defaults.withCredentials).toBe(true);
    expect(axiosInstance.defaults.timeout).toBe(15_000);
  });

  it('attaches X-CSRF-Token on state-changing requests only', async () => {
    document.cookie = 'mediorbit_csrf=test-csrf-token; path=/';

    let seenPostCsrf: unknown;
    let seenGetCsrf: unknown;

    await axiosInstance.post('/appointments', {}, {
      adapter: async (cfg) => {
        seenPostCsrf = cfg.headers.get('X-CSRF-Token');
        return { data: { success: true, data: {} }, status: 200, statusText: 'OK', headers: {}, config: cfg };
      },
    });

    await axiosInstance.get('/appointments', {
      adapter: async (cfg) => {
        seenGetCsrf = cfg.headers.get('X-CSRF-Token');
        return { data: { success: true, data: {} }, status: 200, statusText: 'OK', headers: {}, config: cfg };
      },
    });

    expect(seenPostCsrf).toBe('test-csrf-token');
    expect(seenGetCsrf).toBeUndefined();
  });

  it('invokes unauthorized handler on 401 for protected routes but skips /auth/login', async () => {
    const onUnauthorized = vi.fn();
    const unsubscribe = registerUnauthorizedHandler(onUnauthorized);

    try {
      await expect(
        axiosInstance.get('/auth/login', {
          adapter: async (cfg) => {
            throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', cfg, undefined, {
              status: 401,
              statusText: 'Unauthorized',
              headers: {},
              config: cfg,
              data: { success: false, error: { code: 'UNAUTHORIZED', message: 'Bad login' } },
            });
          },
        }),
      ).rejects.toThrow();
      expect(onUnauthorized).not.toHaveBeenCalled();

      await expect(
        axiosInstance.get('/appointments', {
          adapter: async (cfg) => {
            throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', cfg, undefined, {
              status: 401,
              statusText: 'Unauthorized',
              headers: {},
              config: cfg,
              data: { success: false, error: { code: 'TOKEN_EXPIRED', message: 'Expired' } },
            });
          },
        }),
      ).rejects.toThrow();
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    } finally {
      unsubscribe();
    }
  });

  it('classifies network, timeout, auth, conflict, server, and cancelled errors accurately', () => {
    expect(classifyApiError(makeAxiosError(undefined, 'ERR_NETWORK')).kind).toBe('network');
    expect(classifyApiError(makeAxiosError(undefined, 'ECONNABORTED', 'timeout of 15000ms exceeded')).kind).toBe('timeout');
    expect(classifyApiError(makeAxiosError(401, 'TOKEN_EXPIRED', 'Token expired')).kind).toBe('unauthorized');
    expect(classifyApiError(makeAxiosError(403, 'FORBIDDEN', 'Forbidden')).kind).toBe('forbidden');
    expect(classifyApiError(makeAxiosError(409, 'CONFLICT', 'Slot already booked')).kind).toBe('conflict');
    expect(classifyApiError(makeAxiosError(500, 'INTERNAL_SERVER_ERROR', 'Server failure')).kind).toBe('server');

    const cancelErr = new axios.Cancel('Aborted');
    expect(isAbortError(cancelErr)).toBe(true);
    expect(classifyApiError(cancelErr).kind).toBe('cancelled');

    expect(extractApiErrorMessage(makeAxiosError(409, 'CONFLICT', 'Slot already booked'))).toBe(
      'Slot already booked',
    );
  });
});
