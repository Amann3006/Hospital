import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TOKEN_STORAGE_KEY } from '@/services/api';
import { authService } from '@/services/authService';
import type { AuthUser, LoginPayload, RegisterPayload } from '@/types/auth';
import { AuthContext, type AuthContextValue } from './authContextObject';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    window.localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);

  const isLoading = Boolean(token && verifiedToken !== token && !user);

  useEffect(() => {
    if (!token || user) return;
    let cancelled = false;

    authService
      .getCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setUser(currentUser);
          setVerifiedToken(token);
        }
      })
      .catch(() => {
        if (!cancelled) {
          window.localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setUser(null);
          setVerifiedToken(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, user]);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const result = await authService.login(payload);
    window.localStorage.setItem(TOKEN_STORAGE_KEY, result.token);
    setToken(result.token);
    setUser(result.user);
    setVerifiedToken(result.token);
    return result.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthUser> => {
    const result = await authService.register(payload);
    window.localStorage.setItem(TOKEN_STORAGE_KEY, result.token);
    setToken(result.token);
    setUser(result.user);
    setVerifiedToken(result.token);
    return result.user;
  }, []);

  const logout = useCallback(() => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setVerifiedToken(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, token, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
