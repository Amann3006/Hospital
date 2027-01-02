import { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { InlineRefreshBadge } from '@/components/common/Loader';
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
import { useAppointments } from '@/hooks/useAppointments';
import { useAuth } from '@/hooks/useAuth';
import { useDashboard } from '@/hooks/useDashboard';
import { useDashboardFilters } from '@/hooks/useDashboardFilters';
import { useDebounce } from '@/hooks/useDebounce';
import { useDoctors } from '@/hooks/useDoctors';
import type { Appointment } from '@/types/appointment';
import { extractApiErrorMessage } from '@/utils/errors';
import { getDoctorName } from '@/utils/formatters';

export function PatientDashboardPage() {
  const { user, logout } = useAuth();
  const { data, isLoading, isRefreshing, error, refresh } = useDashboard('patient');
  const { appointments, cancelAppointment } = useAppointments();
  const { doctors, specializations, filters, setFilters, resetFilters } = useDoctors();
  const { searchQuery, setSearchQuery, statusFilter, setStatusFilter } = useDashboardFilters();
  const debouncedSearch = useDebounce(searchQuery, 200).trim().toLowerCase();

  // Local UI state stays inside the page rather than polluting global context
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>();
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);

  const filteredAppointments = useMemo(() => {
    const source = data ? appointments : [];
    return source.filter((appt) => {
      const matchesStatus = statusFilter === 'all' || appt.status === statusFilter;
      const docName = getDoctorName(appt.doctor).toLowerCase();
      const matchesSearch =
        !debouncedSearch ||
        docName.includes(debouncedSearch) ||
        appt.department.toLowerCase().includes(debouncedSearch) ||
        appt.reason.toLowerCase().includes(debouncedSearch);
      return matchesStatus && matchesSearch;
    });
  }, [data, appointments, statusFilter, debouncedSearch]);

  const filteredDoctors = useMemo(() => {
    const source = data ? doctors : [];
    const activeSpec = filters.specialization.toLowerCase();
    return source.filter((doc) => {
      const matchesSpec = !activeSpec || doc.specialization.toLowerCase() === activeSpec;
      const matchesSearch =
        !debouncedSearch ||
        doc.name.toLowerCase().includes(debouncedSearch) ||
        doc.specialization.toLowerCase().includes(debouncedSearch) ||
        doc.department.toLowerCase().includes(debouncedSearch);
      return matchesSpec && matchesSearch;
    });
  }, [data, doctors, filters.specialization, debouncedSearch]);

  const departmentSummary = useMemo(() => {
    const counts = new Map<string, number>();
    for (const doc of doctors) {
      counts.set(doc.department, (counts.get(doc.department) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([department, count]) => ({ department, count }))
      .sort((a, b) => a.department.localeCompare(b.department));
  }, [doctors]);

  const handleCancel = async (appointmentId: string) => {
    setBusyId(appointmentId);
    setActionError('');
    try {
      await cancelAppointment(appointmentId, 'Cancelled from patient dashboard');
      await refresh();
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
      {isLoading && !data ? (
        <DashboardSkeleton />
      ) : error && !data ? (
        <ErrorMessage error={error} onRetry={() => void refresh()} retrying={isRefreshing} />
      ) : data ? (
        <>
          <DashboardHeader
            eyebrow="Patient Portal"
            title={`Welcome back, ${data.user.name.split(' ')[0]}`}
            subtitle="Track upcoming consultations, discover specialists, and manage your healthcare journey in one place."
            action={
              <div className="flex flex-wrap items-center gap-2.5">
                {isRefreshing && <InlineRefreshBadge />}
                <Button
                  onClick={() => {
                    setSelectedDoctorId(undefined);
                    setBookingOpen(true);
                  }}
                >
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  Quick Book
                </Button>
              </div>
            }
          />

          {error && (
            <ErrorMessage
              variant="inline"
              error={error}
              onRetry={() => void refresh()}
              retrying={isRefreshing}
            />
          )}

          {actionError && <ErrorMessage variant="inline" error={actionError} />}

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

          {departmentSummary.length > 0 && (
            <section
              aria-label="Hospital departments"
              className="flex flex-wrap items-center gap-2 rounded-2xl border border-orbit-border/75 bg-orbit-surface/70 px-4 py-3"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orbit-ice mr-1">
                <Building2 className="h-3.5 w-3.5 text-orbit-mint" aria-hidden="true" />
                Departments:
              </span>
              {departmentSummary.map((dept) => (
                <button
                  key={dept.department}
                  type="button"
                  onClick={() => setSearchQuery(dept.department)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-orbit-border bg-orbit-navy/60 px-2.5 py-1 text-xs text-orbit-muted transition hover:border-orbit-mint/50 hover:text-orbit-ice cursor-pointer"
                >
                  <span>{dept.department}</span>
                  <span className="rounded-full bg-orbit-elevated px-1.5 text-[10px] font-medium text-orbit-mint-soft">
                    {dept.count}
                  </span>
                </button>
              ))}
            </section>
          )}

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
            specializations={specializations}
            selectedSpecialization={filters.specialization}
            onSelectSpecialization={(spec) => setFilters({ specialization: spec })}
            onResetFilters={() => {
              resetFilters();
              setSearchQuery('');
            }}
            onBookDoctor={(doctorId) => {
              setSelectedDoctorId(doctorId);
              setBookingOpen(true);
            }}
          />

          <BookAppointmentModal
            open={bookingOpen}
            onClose={() => setBookingOpen(false)}
            doctors={doctors}
            initialDoctorId={selectedDoctorId}
            onBooked={refresh}
          />

          <RescheduleModal
            appointment={rescheduleTarget}
            onClose={() => setRescheduleTarget(null)}
            onRescheduled={refresh}
          />
        </>
      ) : null}
    </DashboardShell>
  );
}
