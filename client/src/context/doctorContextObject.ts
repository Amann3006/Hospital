import { createContext } from 'react';
import type { ListDoctorsParams } from '@/services/doctorService';
import type { CreateDoctorPayload, Doctor } from '@/types/doctor';
import type { ClassifiedApiError } from '@/utils/errors';

export interface DoctorFilters {
  search: string;
  specialization: string;
  department: string;
}

export interface DoctorContextValue {
  doctors: Doctor[];
  selectedDoctor: Doctor | null;
  filters: DoctorFilters;
  loading: boolean;
  isRefreshing: boolean;
  error: ClassifiedApiError | null;
  setFilters: (patch: Partial<DoctorFilters>) => void;
  resetFilters: () => void;
  hydrateDoctors: (items: Doctor[]) => void;
  fetchDoctors: (
    params?: ListDoctorsParams,
    options?: { background?: boolean },
  ) => Promise<Doctor[]>;
  fetchDoctorById: (doctorId: string) => Promise<Doctor | null>;
  createDoctor: (payload: CreateDoctorPayload) => Promise<Doctor>;
  updateDoctor: (
    doctorId: string,
    payload: Partial<Pick<Doctor, 'isAvailable' | 'consultationFee' | 'department'>>,
  ) => Promise<Doctor>;
  updateMyAvailability: (payload: {
    availableDays?: string[];
    availableSlots?: string[];
    isAvailable?: boolean;
  }) => Promise<Doctor>;
  clearError: () => void;
}

export const DoctorContext = createContext<DoctorContextValue | null>(null);
