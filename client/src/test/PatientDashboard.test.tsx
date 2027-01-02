import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppointmentProvider } from '@/context/AppointmentContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextObject';
import { DoctorProvider } from '@/context/DoctorContext';
import { ProtectedRoute } from '@/features/authentication/ProtectedRoute';
import { PublicRoute } from '@/features/authentication/PublicRoute';
import { RoleBasedRoute } from '@/features/authentication/RoleBasedRoute';
import { PatientDashboardPage } from '@/pages/PatientDashboardPage';
import { dashboardService } from '@/services/dashboardService';

vi.mock('@/services/dashboardService', () => ({
  dashboardService: {
    getPatientDashboard: vi.fn(),
    getDoctorDashboard: vi.fn(),
    getAdminDashboard: vi.fn(),
  },
}));

const patientAuth: AuthContextValue = {
  user: { id: 'u1', name: 'Aarav Mehta', email: 'aarav@example.com', role: 'patient' },
  role: 'patient',
  isAuthenticated: true,
  isLoading: false,
  sessionError: null,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  retrySession: vi.fn(),
};

describe('PatientDashboardPage & route guards', () => {
  it('redirects unauthenticated users to /login via ProtectedRoute', () => {
    const anon: AuthContextValue = { ...patientAuth, user: null, isAuthenticated: false };

    render(
      <AuthContext.Provider value={anon}>
        <MemoryRouter initialEntries={['/patient']}>
          <Routes>
            <Route path="/login" element={<p>Login Screen</p>} />
            <Route
              path="/patient"
              element={
                <ProtectedRoute>
                  <p>Protected Patient View</p>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('redirects authenticated users away from /login via PublicRoute', () => {
    render(
      <AuthContext.Provider value={patientAuth}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/patient" element={<p>Patient Home</p>} />
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <p>Login Form</p>
                </PublicRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByText('Patient Home')).toBeInTheDocument();
  });

  it('redirects unauthorized role (patient accessing /admin) back to /patient', () => {
    render(
      <AuthContext.Provider value={patientAuth}>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/patient" element={<p>Patient Home</p>} />
            <Route
              path="/admin"
              element={
                <RoleBasedRoute allowedRoles={['admin']}>
                  <p>Admin Only</p>
                </RoleBasedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByText('Patient Home')).toBeInTheDocument();
  });

  it('shows real API error state with Retry button when backend request fails', async () => {
    vi.mocked(dashboardService.getPatientDashboard).mockRejectedValueOnce(
      new Error('Server unavailable'),
    );

    render(
      <AuthContext.Provider value={patientAuth}>
        <AppointmentProvider>
          <DoctorProvider>
            <MemoryRouter>
              <PatientDashboardPage />
            </MemoryRouter>
          </DoctorProvider>
        </AppointmentProvider>
      </AuthContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Server unavailable');
    });
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('renders loaded patient dashboard data and filters appointments interactively', async () => {
    vi.mocked(dashboardService.getPatientDashboard).mockResolvedValueOnce({
      user: patientAuth.user!,
      profile: null,
      stats: { total: 1, upcoming: 1, completed: 0, cancelled: 0, availableDoctors: 1 },
      countsByStatus: { scheduled: 1, confirmed: 0, completed: 0, cancelled: 0 },
      appointments: [
        {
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
          timeSlot: '10:00',
          reason: 'Cardiac review',
          status: 'scheduled',
        },
      ],
      doctors: [
        {
          _id: 'd1',
          name: 'Dr. Ananya Rao',
          email: 'ananya.rao@mediorbit.dev',
          specialization: 'Cardiology',
          department: 'Cardiology',
          qualifications: ['MD'],
          experienceYears: 12,
          consultationFee: 1400,
          bio: 'Cardiac specialist',
          availableDays: ['Monday'],
          availableSlots: ['10:00'],
          isAvailable: true,
        },
      ],
      recentActivity: [],
    });

    const user = userEvent.setup();
    render(
      <AuthContext.Provider value={patientAuth}>
        <AppointmentProvider>
          <DoctorProvider>
            <MemoryRouter>
              <PatientDashboardPage />
            </MemoryRouter>
          </DoctorProvider>
        </AppointmentProvider>
      </AuthContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Welcome back, Aarav')).toBeInTheDocument();
    });
    expect(screen.getByText('Cardiac review')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Completed' }));
    expect(screen.getByText('No matching appointments')).toBeInTheDocument();
  });
});
