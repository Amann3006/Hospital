import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppointmentProvider } from '@/context/AppointmentContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextObject';
import { DoctorProvider } from '@/context/DoctorContext';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { DoctorDashboardPage } from '@/pages/DoctorDashboardPage';
import { PatientDashboardPage } from '@/pages/PatientDashboardPage';
import { appointmentService } from '@/services/appointmentService';
import { dashboardService } from '@/services/dashboardService';
import { doctorService } from '@/services/doctorService';
import type {
  AdminDashboardData,
  DoctorDashboardData,
  PatientDashboardData,
} from '@/types/dashboard';

vi.mock('@/services/dashboardService', () => ({
  dashboardService: {
    getPatientDashboard: vi.fn(),
    getDoctorDashboard: vi.fn(),
    getAdminDashboard: vi.fn(),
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

function makeAuth(role: 'patient' | 'doctor' | 'admin', name: string): AuthContextValue {
  return {
    user: { id: `${role}-1`, name, email: `${role}@mediorbit.dev`, role },
    role,
    isAuthenticated: true,
    isLoading: false,
    sessionError: null,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    retrySession: vi.fn(),
  };
}

function renderWithProviders(ui: React.ReactElement, auth: AuthContextValue) {
  return render(
    <AuthContext.Provider value={auth}>
      <AppointmentProvider>
        <DoctorProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </DoctorProvider>
      </AppointmentProvider>
    </AuthContext.Provider>,
  );
}

const sampleDoctor = {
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

const sampleAppointment = {
  _id: 'ap1',
  patient: { _id: 'patient-1', name: 'Aarav Mehta', email: 'patient@mediorbit.dev' },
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
  reason: 'Cardiac wellness checkup',
  status: 'scheduled' as const,
};

describe('Dashboard API synchronization integration tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Patient dashboard syncs cancellation, refreshes stats, and preserves visible data', async () => {
    const initial: PatientDashboardData = {
      user: makeAuth('patient', 'Aarav Mehta').user!,
      profile: null,
      stats: { total: 1, upcoming: 1, completed: 0, cancelled: 0, availableDoctors: 1 },
      countsByStatus: { scheduled: 1, confirmed: 0, completed: 0, cancelled: 0 },
      appointments: [sampleAppointment],
      doctors: [sampleDoctor],
      recentActivity: [],
    };
    const afterCancel: PatientDashboardData = {
      ...initial,
      stats: { total: 1, upcoming: 0, completed: 0, cancelled: 1, availableDoctors: 1 },
      countsByStatus: { scheduled: 0, confirmed: 0, completed: 0, cancelled: 1 },
      appointments: [{ ...sampleAppointment, status: 'cancelled' }],
    };

    vi.mocked(dashboardService.getPatientDashboard)
      .mockResolvedValueOnce(initial)
      .mockResolvedValueOnce(afterCancel);
    vi.mocked(appointmentService.cancel).mockResolvedValueOnce({
      ...sampleAppointment,
      status: 'cancelled',
    });

    const user = userEvent.setup();
    renderWithProviders(<PatientDashboardPage />, makeAuth('patient', 'Aarav Mehta'));

    await waitFor(() => expect(screen.getByText('Cardiac wellness checkup')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(appointmentService.cancel).toHaveBeenCalledWith(
        'ap1',
        'Cancelled from patient dashboard',
      );
      expect(dashboardService.getPatientDashboard).toHaveBeenCalledTimes(2);
    });
  });

  it('Doctor dashboard displays real schedule data and confirms an appointment', async () => {
    const docData: DoctorDashboardData = {
      doctor: sampleDoctor,
      today: '2027-01-04',
      stats: { todayCount: 1, upcoming: 1, completed: 0, cancelled: 0, totalPatients: 1 },
      countsByStatus: { scheduled: 1, confirmed: 0, completed: 0, cancelled: 0 },
      todaySchedule: [sampleAppointment],
      appointments: [sampleAppointment],
      recentActivity: [],
    };

    vi.mocked(dashboardService.getDoctorDashboard)
      .mockResolvedValueOnce(docData)
      .mockResolvedValueOnce({
        ...docData,
        countsByStatus: { scheduled: 0, confirmed: 1, completed: 0, cancelled: 0 },
        appointments: [{ ...sampleAppointment, status: 'confirmed' }],
      });
    vi.mocked(appointmentService.update).mockResolvedValueOnce({
      ...sampleAppointment,
      status: 'confirmed',
    });

    const user = userEvent.setup();
    renderWithProviders(<DoctorDashboardPage />, makeAuth('doctor', 'Dr. Ananya Rao'));

    await waitFor(() => expect(screen.getByText('Dr. Ananya Rao')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(appointmentService.update).toHaveBeenCalledWith('ap1', { status: 'confirmed' });
      expect(dashboardService.getDoctorDashboard).toHaveBeenCalledTimes(2);
    });
  });

  it('Admin dashboard loads real hospital stats and toggles doctor availability', async () => {
    const adminData: AdminDashboardData = {
      stats: {
        totalPatients: 5,
        totalDoctors: 1,
        availableDoctors: 1,
        totalAppointments: 1,
        activeAppointments: 1,
        completedAppointments: 0,
        departments: 1,
      },
      countsByStatus: { scheduled: 1, confirmed: 0, completed: 0, cancelled: 0 },
      departments: [{ department: 'Cardiology', doctors: 1, totalAppointments: 1, active: 1, completed: 0 }],
      doctors: [sampleDoctor],
      patients: [],
      appointments: [sampleAppointment],
      recentActivity: [],
    };

    vi.mocked(dashboardService.getAdminDashboard)
      .mockResolvedValueOnce(adminData)
      .mockResolvedValueOnce({
        ...adminData,
        stats: { ...adminData.stats, availableDoctors: 0 },
        doctors: [{ ...sampleDoctor, isAvailable: false }],
      });
    vi.mocked(doctorService.update).mockResolvedValueOnce({ ...sampleDoctor, isAvailable: false });

    const user = userEvent.setup();
    renderWithProviders(<AdminDashboardPage />, makeAuth('admin', 'Hospital Admin'));

    await waitFor(() => expect(screen.getByText('Operations Command Center')).toBeInTheDocument());
    expect(screen.getByText('5')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pause' }));
    await waitFor(() => {
      expect(doctorService.update).toHaveBeenCalledWith('d1', { isAvailable: false });
      expect(dashboardService.getAdminDashboard).toHaveBeenCalledTimes(2);
    });
  });
});
