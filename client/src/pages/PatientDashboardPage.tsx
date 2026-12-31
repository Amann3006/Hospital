import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  RefreshCw,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { DashboardSkeleton } from '@/components/common/Skeleton';
import { ActivityTimeline } from '@/components/dashboard/ActivityTimeline';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { StatisticsGrid } from '@/components/dashboard/StatisticsGrid';
import { BookAppointmentModal } from '@/components/forms/BookAppointmentModal';
import { RescheduleModal } from '@/components/forms/RescheduleModal';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { AppointmentSection } from '@/features/appointments/AppointmentSection';
import { DoctorDiscoveryPanel } from '@/features/patient/DoctorDiscoveryPanel';
import { StatusBreakdownBar } from '@/features/patient/StatusBreakdownBar';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardFilters } from '@/hooks/useDashboardFilters';
import { useDebounce } from '@/hooks/useDebounce';
import { appointmentService } from '@/services/appointmentService';
import { dashboardService } from '@/services/dashboardService';
import type { Appointment } from '@/types/appointment';
import type { PatientDashboardData } from '@/types/dashboard';
import { extractApiErrorMessage } from '@/utils/errors';
import { getDoctorName } from '@/utils/formatters';

export function PatientDashboardPage() {
  const { user, logout } = useAuth();
  const { searchQuery, setSearchQuery, statusFilter, setStatusFilter } = useDashboardFilters();
  const debouncedSearch = useDebounce(searchQuery, 200).trim().toLowerCase();

  const [data, setData] = useState<PatientDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>();
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardService.getPatientDashboard();
      setData(response);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load patient dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    dashboardService
      .getPatientDashboard()
      .then((response) => {
        if (!cancelled) {
          setData(response);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, 'Failed to load patient dashboard'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredAppointments = useMemo(() => {
    if (!data) return [];
    return data.appointments.filter((appt) => {
      const matchesStatus = statusFilter === 'all' || appt.status === statusFilter;
      const docName = getDoctorName(appt.doctor).toLowerCase();
      const matchesSearch =
        !debouncedSearch ||
        docName.includes(debouncedSearch) ||
        appt.department.toLowerCase().includes(debouncedSearch) ||
        appt.reason.toLowerCase().includes(debouncedSearch);
      return matchesStatus && matchesSearch;
    });
  }, [data, statusFilter, debouncedSearch]);

  const filteredDoctors = useMemo(() => {
    if (!data) return [];
    return data.doctors.filter((doc) => {
      if (!debouncedSearch) return true;
      return (
        doc.name.toLowerCase().includes(debouncedSearch) ||
        doc.specialization.toLowerCase().includes(debouncedSearch) ||
        doc.department.toLowerCase().includes(debouncedSearch)
      );
    });
  }, [data, debouncedSearch]);

  const handleCancel = async (appointmentId: string) => {
    setBusyId(appointmentId);
    setActionError('');
    try {
      await appointmentService.cancel(appointmentId, 'Cancelled from patient dashboard');
      await loadDashboard();
    } catch (err) {
      setActionError(extractApiErrorMessage(err, 'Unable to cancel appointment'));
    } finally {
      setBusyId(null);
    }
  };

  if (!user) return null;

  return (
    <DashboardShell
      user={user}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      notifications={data?.recentActivity ?? []}
      onLogout={logout}
    >
      {loading && !data ? (
        <DashboardSkeleton />
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-orbit-danger/40 bg-orbit-surface p-6 text-center"
        >
          <p className="text-sm font-semibold text-red-300">{error}</p>
          <Button className="mt-4" variant="secondary" onClick={() => void loadDashboard()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : data ? (
        <>
          <DashboardHeader
            eyebrow="Patient Portal"
            title={`Welcome back, ${data.user.name.split(' ')[0]}`}
            subtitle="Track upcoming consultations, discover specialists, and manage your healthcare journey in one place."
            action={
              <Button
                onClick={() => {
                  setSelectedDoctorId(undefined);
                  setBookingOpen(true);
                }}
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                Quick Book
              </Button>
            }
          />

          {actionError && (
            <p
              role="alert"
              className="rounded-xl border border-orbit-danger/40 bg-orbit-danger/10 px-4 py-2.5 text-xs text-red-300"
            >
              {actionError}
            </p>
          )}

          <StatisticsGrid
            stats={[
              {
                id: 'upcoming',
                label: 'Upcoming Visits',
                value: data.stats.upcoming,
                hint: 'Scheduled or confirmed',
                icon: Calendar,
                accent: 'mint',
              },
              {
                id: 'completed',
                label: 'Completed',
                value: data.stats.completed,
                hint: 'Past consultations',
                icon: CheckCircle2,
                accent: 'success',
              },
              {
                id: 'cancelled',
                label: 'Cancelled',
                value: data.stats.cancelled,
                hint: 'Freed time slots',
                icon: XCircle,
                accent: 'danger',
              },
              {
                id: 'doctors',
                label: 'Available Doctors',
                value: data.stats.availableDoctors,
                hint: 'Accepting bookings',
                icon: Stethoscope,
                accent: 'info',
              },
            ]}
          />

          <StatusBreakdownBar counts={data.countsByStatus} />

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <AppointmentSection
                title="My Appointments"
                subtitle="Filter by status, reschedule, or cancel active bookings"
                appointments={filteredAppointments}
                viewerRole="patient"
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                busyId={busyId}
                onReschedule={(appt) => setRescheduleTarget(appt)}
                onCancel={(id) => void handleCancel(id)}
              />
            </div>
            <ActivityTimeline events={data.recentActivity} title="Care Timeline" />
          </div>

          <DoctorDiscoveryPanel
            doctors={filteredDoctors}
            onBookDoctor={(doctorId) => {
              setSelectedDoctorId(doctorId);
              setBookingOpen(true);
            }}
          />

          <BookAppointmentModal
            open={bookingOpen}
            onClose={() => setBookingOpen(false)}
            doctors={data.doctors}
            initialDoctorId={selectedDoctorId}
            onBooked={loadDashboard}
          />

          <RescheduleModal
            appointment={rescheduleTarget}
            onClose={() => setRescheduleTarget(null)}
            onRescheduled={loadDashboard}
          />
        </>
      ) : null}
    </DashboardShell>
  );
}
