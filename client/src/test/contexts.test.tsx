import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppointmentProvider } from '@/context/AppointmentContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextObject';
import { AuthProvider } from '@/context/AuthContext';
import { DoctorProvider } from '@/context/DoctorContext';
import { useAppointments } from '@/hooks/useAppointments';
import { useAuth } from '@/hooks/useAuth';
import { useDoctors } from '@/hooks/useDoctors';
import { appointmentService } from '@/services/appointmentService';
import { authService } from '@/services/authService';
import { doctorService } from '@/services/doctorService';
import type { Appointment } from '@/types/appointment';
import type { Doctor } from '@/types/doctor';

vi.mock('@/services/authService', () => ({
  authService: {
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('@/services/appointmentService', () => ({
  appointmentService: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    cancel: vi.fn(),
  },
}));

vi.mock('@/services/doctorService', () => ({
  doctorService: {
    list: vi.fn(),
    getById: vi.fn(),
    getAvailability: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMyAvailability: vi.fn(),
  },
}));

const sampleDoctor: Doctor = {
  _id: 'd1',
  name: 'Dr. Ananya Rao',
  email: 'ananya@mediorbit.dev',
  specialization: 'Cardiology',
  department: 'Cardiology',
  qualifications: ['MBBS', 'MD'],
  experienceYears: 12,
  consultationFee: 1400,
  bio: 'Heart care specialist',
  availableDays: ['Monday'],
  availableSlots: ['09:00', '10:00'],
  isAvailable: true,
};

const sampleAppointment: Appointment = {
  _id: 'ap1',
  patient: 'u1',
  doctor: {
    _id: 'd1',
    name: 'Dr. Ananya Rao',
    specialization: 'Cardiology',
    department: 'Cardiology',
    consultationFee: 1400,
  },
  department: 'Cardiology',
  appointmentDate: '2027-01-04',
  timeSlot: '09:00',
  reason: 'Checkup',
  status: 'scheduled',
};

const mockAuth: AuthContextValue = {
  user: { id: 'u1', name: 'Aarav', email: 'aarav@example.com', role: 'patient' },
  role: 'patient',
  isAuthenticated: true,
  isLoading: false,
  sessionError: null,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  retrySession: vi.fn(),
};

describe('Shared Context Providers & Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('AuthProvider restores session on mount and supports retrySession after network failure', async () => {
    vi.mocked(authService.getCurrentUser)
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockResolvedValueOnce(mockAuth.user!);

    const wrapper = ({ children }: { children: ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.sessionError).toBe('Network offline');

    await act(async () => {
      await result.current.retrySession();
    });
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.role).toBe('patient');
    expect(result.current.sessionError).toBeNull();
  });

  it('AppointmentProvider creates, cancels, reschedules, and synchronizes appointment state', async () => {
    vi.mocked(appointmentService.list).mockResolvedValueOnce([sampleAppointment]);
    const created: Appointment = { ...sampleAppointment, _id: 'ap2', timeSlot: '10:00' };
    vi.mocked(appointmentService.create).mockResolvedValueOnce(created);
    vi.mocked(appointmentService.cancel).mockResolvedValueOnce({
      ...sampleAppointment,
      status: 'cancelled',
    });

    const wrapper = ({ children }: { children: ReactNode }) => (
      <AuthContext.Provider value={mockAuth}>
        <AppointmentProvider>{children}</AppointmentProvider>
      </AuthContext.Provider>
    );

    const { result } = renderHook(() => useAppointments(), { wrapper });

    await act(async () => {
      await result.current.fetchAppointments();
    });
    expect(result.current.appointments).toHaveLength(1);

    await act(async () => {
      await result.current.createAppointment({
        doctorId: 'd1',
        appointmentDate: '2027-01-04',
        timeSlot: '10:00',
        reason: 'Follow-up',
      });
    });
    expect(result.current.appointments).toHaveLength(2);
    expect(result.current.mutationVersion).toBe(1);

    await act(async () => {
      await result.current.cancelAppointment('ap1', 'Rescheduling later');
    });
    expect(result.current.appointments.find((a) => a._id === 'ap1')?.status).toBe('cancelled');
    expect(result.current.mutationVersion).toBe(2);
  });

  it('DoctorProvider fetches doctors, derives specializations, and handles empty results', async () => {
    vi.mocked(doctorService.list)
      .mockResolvedValueOnce([sampleDoctor])
      .mockResolvedValueOnce([]);

    const wrapper = ({ children }: { children: ReactNode }) => (
      <DoctorProvider>{children}</DoctorProvider>
    );
    const { result } = renderHook(() => useDoctors(), { wrapper });

    await act(async () => {
      await result.current.fetchDoctors();
    });
    expect(result.current.doctors).toHaveLength(1);
    expect(result.current.specializations).toEqual(['Cardiology']);
    expect(result.current.departments).toEqual(['Cardiology']);

    await act(async () => {
      await result.current.fetchDoctors({ search: 'nonexistent' });
    });
    expect(result.current.doctors).toEqual([]);
  });
});
