import axios from 'axios';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authService } from '@/services/authService';
import type { AuthUser, LoginPayload, RegisterPayload } from '@/types/auth';
import { extractApiErrorMessage } from '@/utils/errors';
import { AuthContext, type AuthContextValue } from './authContextObject';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  // Always verify session against the backend HttpOnly cookie on initial load
  useEffect(() => {
    let cancelled = false;

    authService
      .getCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setUser(currentUser);
          setSessionError(null);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        setUser(null);
        // 401 simply means no active session; surface genuine network/server errors
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          setSessionError(null);
        } else {
          setSessionError(extractApiErrorMessage(error, 'Unable to verify session'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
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
      isAuthenticated: Boolean(user),
      isLoading,
      sessionError,
      login,
      register,
      logout,
    }),
    [user, isLoading, sessionError, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
