import { useCallback, useEffect, useRef, useState } from 'react';
import { isAbortError } from '@/api/axiosInstance';
import { dashboardService } from '@/services/dashboardService';
import type {
  AdminDashboardData,
  DoctorDashboardData,
  PatientDashboardData,
} from '@/types/dashboard';
import { classifyApiError, type ClassifiedApiError } from '@/utils/errors';
import { useAppointments } from './useAppointments';
import { useDoctors } from './useDoctors';

export type DashboardRole = 'patient' | 'doctor' | 'admin';

export type DashboardDataMap = {
  patient: PatientDashboardData;
  doctor: DoctorDashboardData;
  admin: AdminDashboardData;
};

export interface UseDashboardResult<T> {
  data: T | null;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
  isLoading: boolean;
  isRefreshing: boolean;
  error: ClassifiedApiError | null;
  refresh: () => Promise<void>;
}

const FALLBACK_MESSAGES: Record<DashboardRole, string> = {
  patient: 'Failed to load patient dashboard',
  doctor: 'Failed to load doctor workspace',
  admin: 'Failed to load admin overview',
};

function fetchByRole<R extends DashboardRole>(
  role: R,
  signal: AbortSignal,
): Promise<DashboardDataMap[R]> {
  switch (role) {
    case 'patient':
      return dashboardService.getPatientDashboard(signal) as Promise<DashboardDataMap[R]>;
    case 'doctor':
      return dashboardService.getDoctorDashboard(signal) as Promise<DashboardDataMap[R]>;
    case 'admin':
      return dashboardService.getAdminDashboard(signal) as Promise<DashboardDataMap[R]>;
  }
}

/**
 * Fetches role-specific dashboard statistics and data from the Express backend.
 * - Uses AbortController to cancel obsolete requests on unmount / Strict Mode remount.
 * - Guards against stale responses via request sequence IDs.
 * - Preserves existing dashboard data during background refreshes.
 * - Hydrates AppointmentContext and DoctorContext from the same single API response
 *   to avoid redundant fetches on initial load.
 */
export function useDashboard<R extends DashboardRole>(
  role: R,
): UseDashboardResult<DashboardDataMap[R]> {
  const { hydrateAppointments } = useAppointments();
  const { hydrateDoctors } = useDoctors();

  const [data, setData] = useState<DashboardDataMap[R] | null>(null);
  const [loadedRole, setLoadedRole] = useState<DashboardRole | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<ClassifiedApiError | null>(null);

  const controllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const applyResponse = useCallback(
    (response: DashboardDataMap[R], targetRole: R) => {
      setData(response);
      setLoadedRole(targetRole);
      setError(null);

      // Hydrate shared Context stores from the authoritative dashboard payload
      hydrateAppointments(response.appointments);
      if (targetRole === 'patient') {
        hydrateDoctors((response as PatientDashboardData).doctors);
      } else if (targetRole === 'admin') {
        hydrateDoctors((response as AdminDashboardData).doctors);
      } else if (targetRole === 'doctor') {
        hydrateDoctors([(response as DoctorDashboardData).doctor]);
      }
    },
    [hydrateAppointments, hydrateDoctors],
  );

  // Fetch dashboard payload whenever role mounts or changes; abort cleanly on unmount.
  // Loading state is derived from `loadedRole !== role && !error`, avoiding synchronous setState in useEffect.
  useEffect(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    fetchByRole(role, controller.signal)
      .then((response) => {
        if (requestIdRef.current !== requestId) return;
        applyResponse(response, role);
      })
      .catch((err) => {
        if (isAbortError(err) || requestIdRef.current !== requestId) return;
        setLoadedRole(role);
        setError(classifyApiError(err, FALLBACK_MESSAGES[role]));
      });

    return () => {
      controller.abort();
      requestIdRef.current += 1;
    };
  }, [role, applyResponse]);

  const refresh = useCallback(async (): Promise<void> => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    setIsRefreshing(true);
    setError(null);

    try {
      const response = await fetchByRole(role, controller.signal);
      if (requestIdRef.current !== requestId) return;
      applyResponse(response, role);
    } catch (err) {
      if (isAbortError(err) || requestIdRef.current !== requestId) return;
      setError(classifyApiError(err, FALLBACK_MESSAGES[role]));
    } finally {
      if (requestIdRef.current === requestId) {
        setIsRefreshing(false);
      }
    }
  }, [role, applyResponse]);

  const isLoading = loadedRole !== role;

  return {
    data: loadedRole === role ? data : null,
    setData,
    isLoading,
    isRefreshing,
    error: loadedRole === role ? error : null,
    refresh,
  };
}
