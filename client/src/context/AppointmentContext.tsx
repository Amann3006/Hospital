import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isAbortError } from '@/api/axiosInstance';
import { useAuth } from '@/hooks/useAuth';
import {
  appointmentService,
  type ListAppointmentsParams,
} from '@/services/appointmentService';
import type {
  Appointment,
  AppointmentStatus,
  CreateAppointmentPayload,
  UpdateAppointmentPayload,
} from '@/types/appointment';
import { classifyApiError, type ClassifiedApiError } from '@/utils/errors';
import {
  AppointmentContext,
  type AppointmentContextValue,
} from './appointmentContextObject';

function AppointmentStore({ userId, children }: { userId: string | null; children: ReactNode }) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<ClassifiedApiError | null>(null);
  const [mutationVersion, setMutationVersion] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const hasLoadedRef = useRef(false);

  // Abort any in-flight appointment request when unmounting or switching authenticated users
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      requestIdRef.current += 1;
    };
  }, []);

  const hydrateAppointments = useCallback((items: Appointment[]) => {
    hasLoadedRef.current = true;
    setAppointments(items);
    setError(null);
    setLoading(false);
    setIsRefreshing(false);
  }, []);

  const fetchAppointments = useCallback(
    async (
      params?: ListAppointmentsParams,
      options?: { background?: boolean },
    ): Promise<Appointment[]> => {
      if (!userId) {
        setAppointments([]);
        return [];
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const requestId = ++requestIdRef.current;

      const isBackground = Boolean(options?.background) || hasLoadedRef.current;
      if (isBackground) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const items = await appointmentService.list(params, controller.signal);
        if (requestIdRef.current !== requestId) return items;
        hasLoadedRef.current = true;
        setAppointments(items);
        return items;
      } catch (err) {
        if (isAbortError(err) || requestIdRef.current !== requestId) {
          return [];
        }
        const classified = classifyApiError(err, 'Failed to load appointments');
        setError(classified);
        throw err;
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [userId],
  );

  const upsertAppointment = useCallback((updated: Appointment) => {
    setAppointments((prev) => {
      const exists = prev.some((item) => item._id === updated._id);
      if (exists) {
        return prev.map((item) => (item._id === updated._id ? updated : item));
      }
      return [updated, ...prev];
    });
    setMutationVersion((version) => version + 1);
  }, []);

  const createAppointment = useCallback(
    async (payload: CreateAppointmentPayload): Promise<Appointment> => {
      setError(null);
      try {
        const created = await appointmentService.create(payload);
        upsertAppointment(created);
        return created;
      } catch (err) {
        const classified = classifyApiError(err, 'Could not book appointment');
        setError(classified);
        throw err;
      }
    },
    [upsertAppointment],
  );

  const cancelAppointment = useCallback(
    async (appointmentId: string, notes?: string): Promise<Appointment> => {
      setError(null);
      try {
        const updated = await appointmentService.cancel(appointmentId, notes);
        upsertAppointment(updated);
        return updated;
      } catch (err) {
        const classified = classifyApiError(err, 'Unable to cancel appointment');
        setError(classified);
        throw err;
      }
    },
    [upsertAppointment],
  );

  const rescheduleAppointment = useCallback(
    async (
      appointmentId: string,
      payload: Pick<UpdateAppointmentPayload, 'appointmentDate' | 'timeSlot' | 'reason' | 'notes'>,
    ): Promise<Appointment> => {
      setError(null);
      try {
        const updated = await appointmentService.update(appointmentId, payload);
        upsertAppointment(updated);
        return updated;
      } catch (err) {
        const classified = classifyApiError(err, 'Failed to reschedule appointment');
        setError(classified);
        throw err;
      }
    },
    [upsertAppointment],
  );

  const updateAppointmentStatus = useCallback(
    async (appointmentId: string, status: AppointmentStatus): Promise<Appointment> => {
      setError(null);
      try {
        const updated = await appointmentService.update(appointmentId, { status });
        upsertAppointment(updated);
        return updated;
      } catch (err) {
        const classified = classifyApiError(err, 'Unable to update appointment status');
        setError(classified);
        throw err;
      }
    },
    [upsertAppointment],
  );

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<AppointmentContextValue>(
    () => ({
      appointments,
      loading,
      isRefreshing,
      error,
      mutationVersion,
      fetchAppointments,
      hydrateAppointments,
      createAppointment,
      cancelAppointment,
      rescheduleAppointment,
      updateAppointmentStatus,
      clearError,
    }),
    [
      appointments,
      loading,
      isRefreshing,
      error,
      mutationVersion,
      fetchAppointments,
      hydrateAppointments,
      createAppointment,
      cancelAppointment,
      rescheduleAppointment,
      updateAppointmentStatus,
      clearError,
    ],
  );

  return <AppointmentContext.Provider value={value}>{children}</AppointmentContext.Provider>;
}

/**
 * Keying AppointmentStore by authenticated userId automatically resets all cached
 * appointment state on login, logout, or account switch without calling setState in useEffect.
 */
export function AppointmentProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  return (
    <AppointmentStore key={userId ?? 'anonymous'} userId={userId}>
      {children}
    </AppointmentStore>
  );
}
