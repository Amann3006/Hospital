import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isAbortError } from '@/api/axiosInstance';
import { doctorService, type ListDoctorsParams } from '@/services/doctorService';
import type { CreateDoctorPayload, Doctor } from '@/types/doctor';
import { classifyApiError, type ClassifiedApiError } from '@/utils/errors';
import {
  DoctorContext,
  type DoctorContextValue,
  type DoctorFilters,
} from './doctorContextObject';

const DEFAULT_FILTERS: DoctorFilters = {
  search: '',
  specialization: '',
  department: '',
};

export function DoctorProvider({ children }: { children: ReactNode }) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [filters, setFiltersState] = useState<DoctorFilters>(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<ClassifiedApiError | null>(null);

  const listControllerRef = useRef<AbortController | null>(null);
  const listRequestIdRef = useRef(0);
  const detailControllerRef = useRef<AbortController | null>(null);
  const detailRequestIdRef = useRef(0);
  const hasLoadedRef = useRef(false);

  // Abort any in-flight doctor list or detail requests on unmount
  useEffect(() => {
    return () => {
      listControllerRef.current?.abort();
      detailControllerRef.current?.abort();
    };
  }, []);

  const setFilters = useCallback((patch: Partial<DoctorFilters>) => {
    setFiltersState((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
  }, []);

  const hydrateDoctors = useCallback((items: Doctor[]) => {
    hasLoadedRef.current = true;
    setDoctors(items);
    setError(null);
    setLoading(false);
    setIsRefreshing(false);
  }, []);

  const fetchDoctors = useCallback(
    async (
      params?: ListDoctorsParams,
      options?: { background?: boolean },
    ): Promise<Doctor[]> => {
      listControllerRef.current?.abort();
      const controller = new AbortController();
      listControllerRef.current = controller;
      const requestId = ++listRequestIdRef.current;

      const isBackground = Boolean(options?.background) || hasLoadedRef.current;
      if (isBackground) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const result = await doctorService.list(params, controller.signal);
        if (listRequestIdRef.current !== requestId) return result;
        hasLoadedRef.current = true;
        setDoctors(result);
        return result;
      } catch (err) {
        if (isAbortError(err) || listRequestIdRef.current !== requestId) {
          return [];
        }
        setError(classifyApiError(err, 'Failed to load doctors'));
        throw err;
      } finally {
        if (listRequestIdRef.current === requestId) {
          setLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [],
  );

  const fetchDoctorById = useCallback(async (doctorId: string): Promise<Doctor | null> => {
    detailControllerRef.current?.abort();
    const controller = new AbortController();
    detailControllerRef.current = controller;
    const requestId = ++detailRequestIdRef.current;

    setError(null);
    try {
      const doctor = await doctorService.getById(doctorId, controller.signal);
      if (detailRequestIdRef.current !== requestId) return null;
      setSelectedDoctor(doctor);
      return doctor;
    } catch (err) {
      if (isAbortError(err) || detailRequestIdRef.current !== requestId) {
        return null;
      }
      setError(classifyApiError(err, 'Failed to load doctor details'));
      throw err;
    }
  }, []);

  const upsertDoctor = useCallback((updated: Doctor) => {
    setDoctors((prev) => {
      const exists = prev.some((d) => d._id === updated._id);
      return exists ? prev.map((d) => (d._id === updated._id ? updated : d)) : [updated, ...prev];
    });
    setSelectedDoctor((prev) => (prev?._id === updated._id ? updated : prev));
  }, []);

  const createDoctor = useCallback(
    async (payload: CreateDoctorPayload): Promise<Doctor> => {
      setError(null);
      try {
        const created = await doctorService.create(payload);
        upsertDoctor(created);
        return created;
      } catch (err) {
        setError(classifyApiError(err, 'Failed to create doctor'));
        throw err;
      }
    },
    [upsertDoctor],
  );

  const updateDoctor = useCallback(
    async (
      doctorId: string,
      payload: Partial<Pick<Doctor, 'isAvailable' | 'consultationFee' | 'department'>>,
    ): Promise<Doctor> => {
      setError(null);
      try {
        const updated = await doctorService.update(doctorId, payload);
        upsertDoctor(updated);
        return updated;
      } catch (err) {
        setError(classifyApiError(err, 'Unable to update doctor availability'));
        throw err;
      }
    },
    [upsertDoctor],
  );

  const updateMyAvailability = useCallback(
    async (payload: {
      availableDays?: string[];
      availableSlots?: string[];
      isAvailable?: boolean;
    }): Promise<Doctor> => {
      setError(null);
      try {
        const updated = await doctorService.updateMyAvailability(payload);
        upsertDoctor(updated);
        return updated;
      } catch (err) {
        setError(classifyApiError(err, 'Could not update schedule'));
        throw err;
      }
    },
    [upsertDoctor],
  );

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<DoctorContextValue>(
    () => ({
      doctors,
      selectedDoctor,
      filters,
      loading,
      isRefreshing,
      error,
      setFilters,
      resetFilters,
      hydrateDoctors,
      fetchDoctors,
      fetchDoctorById,
      createDoctor,
      updateDoctor,
      updateMyAvailability,
      clearError,
    }),
    [
      doctors,
      selectedDoctor,
      filters,
      loading,
      isRefreshing,
      error,
      setFilters,
      resetFilters,
      hydrateDoctors,
      fetchDoctors,
      fetchDoctorById,
      createDoctor,
      updateDoctor,
      updateMyAvailability,
      clearError,
    ],
  );

  return <DoctorContext.Provider value={value}>{children}</DoctorContext.Provider>;
}
