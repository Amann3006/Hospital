import { useCallback, useEffect, useRef, useState } from 'react';
import { isAbortError } from '@/api/axiosInstance';
import { classifyApiError, type ClassifiedApiError } from '@/utils/errors';

export type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseAsyncState<T> {
  data: T | null;
  error: ClassifiedApiError | null;
  status: AsyncStatus;
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
}

export interface UseAsyncReturn<T, Args extends unknown[]> extends UseAsyncState<T> {
  execute: (...args: Args) => Promise<T | undefined>;
  reset: () => void;
  cancel: () => void;
}

/**
 * Reusable hook for managing asynchronous operations with AbortController
 * cancellation, stale-response protection, and typed error classification.
 */
export function useAsync<T, Args extends unknown[] = []>(
  asyncFn: (signal: AbortSignal, ...args: Args) => Promise<T>,
  fallbackErrorMessage = 'Request failed. Please try again.',
): UseAsyncReturn<T, Args> {
  const [state, setState] = useState<UseAsyncState<T>>({
    data: null,
    error: null,
    status: 'idle',
    isLoading: false,
    isSuccess: false,
    isError: false,
  });

  const controllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const asyncFnRef = useRef(asyncFn);
  const fallbackRef = useRef(fallbackErrorMessage);

  useEffect(() => {
    asyncFnRef.current = asyncFn;
    fallbackRef.current = fallbackErrorMessage;
  }, [asyncFn, fallbackErrorMessage]);

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    requestIdRef.current += 1;
  }, []);

  // Abort any in-flight operation when the consuming component unmounts
  useEffect(() => cancel, [cancel]);

  const execute = useCallback(async (...args: Args): Promise<T | undefined> => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    setState((prev) => ({
      ...prev,
      error: null,
      status: 'loading',
      isLoading: true,
      isSuccess: false,
      isError: false,
    }));

    try {
      const result = await asyncFnRef.current(controller.signal, ...args);
      if (requestIdRef.current !== requestId) return undefined;

      setState({
        data: result,
        error: null,
        status: 'success',
        isLoading: false,
        isSuccess: true,
        isError: false,
      });
      return result;
    } catch (err) {
      if (isAbortError(err) || requestIdRef.current !== requestId) {
        return undefined;
      }
      const classified = classifyApiError(err, fallbackRef.current);
      setState({
        data: null,
        error: classified,
        status: 'error',
        isLoading: false,
        isSuccess: false,
        isError: true,
      });
      return undefined;
    }
  }, []);

  const reset = useCallback(() => {
    cancel();
    setState({
      data: null,
      error: null,
      status: 'idle',
      isLoading: false,
      isSuccess: false,
      isError: false,
    });
  }, [cancel]);

  return {
    ...state,
    execute,
    reset,
    cancel,
  };
}
