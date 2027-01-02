import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isAbortError, registerUnauthorizedHandler } from '@/api/axiosInstance';
import { authService } from '@/services/authService';
import type { AuthUser, LoginPayload, RegisterPayload } from '@/types/auth';
import { classifyApiError } from '@/utils/errors';
import { AuthContext, type AuthContextValue } from './authContextObject';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  // Track active session restore controller so overlapping checks or unmount abort cleanly
  const restoreControllerRef = useRef<AbortController | null>(null);
  const restoreRequestIdRef = useRef(0);

  const retrySession = useCallback(async (): Promise<void> => {
    restoreControllerRef.current?.abort();
    const controller = new AbortController();
    restoreControllerRef.current = controller;
    const requestId = ++restoreRequestIdRef.current;

    setIsLoading(true);
    try {
      const currentUser = await authService.getCurrentUser(controller.signal);
      if (restoreRequestIdRef.current !== requestId) return;
      setUser(currentUser);
      setSessionError(null);
    } catch (error) {
      if (isAbortError(error) || restoreRequestIdRef.current !== requestId) return;
      setUser(null);
      const classified = classifyApiError(error, 'Unable to verify session');
      if (classified.kind === 'unauthorized') {
        setSessionError(null);
      } else {
        setSessionError(classified.message);
      }
    } finally {
      if (restoreRequestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, []);

  // Restore session once on mount from the HttpOnly JWT cookie.
  // Initial `isLoading` is already `true`, so no synchronous setState runs inside the effect.
  useEffect(() => {
    const controller = new AbortController();
    restoreControllerRef.current = controller;
    const requestId = ++restoreRequestIdRef.current;

    authService
      .getCurrentUser(controller.signal)
      .then((currentUser) => {
        if (restoreRequestIdRef.current !== requestId) return;
        setUser(currentUser);
        setSessionError(null);
      })
      .catch((error) => {
        if (isAbortError(error) || restoreRequestIdRef.current !== requestId) return;
        setUser(null);
        const classified = classifyApiError(error, 'Unable to verify session');
        // 401 simply means no active session cookie; surface network/server failures cleanly
        if (classified.kind === 'unauthorized') {
          setSessionError(null);
        } else {
          setSessionError(classified.message);
        }
      })
      .finally(() => {
        if (restoreRequestIdRef.current === requestId) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
      restoreRequestIdRef.current += 1;
    };
  }, []);

  // Synchronize auth state if any protected API request receives 401 (expired/revoked session)
  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      setUser(null);
      setSessionError('Your session has expired. Please sign in again.');
    });
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const loggedInUser = await authService.login(payload);
    setUser(loggedInUser);
    setSessionError(null);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthUser> => {
    const registeredUser = await authService.register(payload);
    setUser(registeredUser);
    setSessionError(null);
    return registeredUser;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setSessionError(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? null,
      isAuthenticated: Boolean(user),
      isLoading,
      sessionError,
      login,
      register,
      logout,
      retrySession,
    }),
    [user, isLoading, sessionError, login, register, logout, retrySession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
