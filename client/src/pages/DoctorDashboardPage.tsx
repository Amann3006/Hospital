import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock3, Users } from 'lucide-react';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { InlineRefreshBadge } from '@/components/common/Loader';
import { DashboardSkeleton } from '@/components/common/Skeleton';
import { ActivityTimeline } from '@/components/dashboard/ActivityTimeline';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { StatisticsGrid } from '@/components/dashboard/StatisticsGrid';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { AppointmentSection } from '@/features/appointments/AppointmentSection';
import { AvailabilityManager } from '@/features/doctor/AvailabilityManager';
import { TodayScheduleList } from '@/features/doctor/TodayScheduleList';
import { useAppointments } from '@/hooks/useAppointments';
import { useAuth } from '@/hooks/useAuth';
import { useDashboard } from '@/hooks/useDashboard';
import { useDashboardFilters } from '@/hooks/useDashboardFilters';
import { useDebounce } from '@/hooks/useDebounce';
import type { AppointmentStatus } from '@/types/appointment';
import { extractApiErrorMessage } from '@/utils/errors';
import { getPatientName } from '@/utils/formatters';

export function DoctorDashboardPage() {
  const { user, logout } = useAuth();
  const { data, setData, isLoading, isRefreshing, error, refresh } = useDashboard('doctor');
  const { appointments, updateAppointmentStatus, cancelAppointment } = useAppointments();
  const { searchQuery, setSearchQuery, statusFilter, setStatusFilter } = useDashboardFilters();
  const debouncedSearch = useDebounce(searchQuery, 200).trim().toLowerCase();

  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredAppointments = useMemo(() => {
    const source = data ? appointments : [];
    return source.filter((appt) => {
      const matchesStatus = statusFilter === 'all' || appt.status === statusFilter;
      const patientName = getPatientName(appt.patient).toLowerCase();
      const matchesSearch =
        !debouncedSearch ||
        patientName.includes(debouncedSearch) ||
        appt.reason.toLowerCase().includes(debouncedSearch) ||
        appt.appointmentDate.includes(debouncedSearch);
      return matchesStatus && matchesSearch;
    });
  }, [data, appointments, statusFilter, debouncedSearch]);

  const handleStatusChange = async (appointmentId: string, status: AppointmentStatus) => {
    setBusyId(appointmentId);
    setActionError('');
    try {
      await updateAppointmentStatus(appointmentId, status);
      await refresh();
    } catch (err) {
      setActionError(extractApiErrorMessage(err, 'Could not update appointment status'));
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (appointmentId: string) => {
    setBusyId(appointmentId);
    setActionError('');
    try {
      await cancelAppointment(appointmentId, 'Cancelled by clinician');
      await refresh();
    } catch (err) {
      setActionError(extractApiErrorMessage(err, 'Could not cancel appointment'));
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
            eyebrow="Doctor Workspace"
            title={data.doctor.name}
            subtitle={`${data.doctor.specialization} · ${data.doctor.department} — manage today's schedule, patient consultations, and availability.`}
            action={isRefreshing ? <InlineRefreshBadge /> : undefined}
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
                id: 'today',
                label: "Today's Visits",
                value: data.stats.todayCount,
                hint: data.today,
                icon: Clock3,
                accent: 'mint',
              },
              {
                id: 'upcoming',
                label: 'Upcoming',
                value: data.stats.upcoming,
                hint: 'Scheduled or confirmed',
                icon: Calendar,
                accent: 'info',
              },
              {
                id: 'completed',
                label: 'Completed',
                value: data.stats.completed,
                hint: 'Finished consultations',
                icon: CheckCircle2,
                accent: 'success',
              },
              {
                id: 'patients',
                label: 'Unique Patients',
                value: data.stats.totalPatients,
                hint: 'Seen or booked',
                icon: Users,
                accent: 'warning',
              },
            ]}
          />

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="space-y-6 xl:col-span-2">
              <TodayScheduleList appointments={data.todaySchedule} today={data.today} />
              <AppointmentSection
                id="consultations"
                title="Patient Consultations"
                subtitle="Confirm, complete, or cancel patient appointments"
                appointments={filteredAppointments}
                viewerRole="doctor"
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                busyId={busyId}
                onStatusChange={(id, status) => void handleStatusChange(id, status)}
                onCancel={(id) => void handleCancel(id)}
              />
            </div>

            <div className="space-y-6">
              <AvailabilityManager
                doctor={data.doctor}
                onSaved={(updated) =>
                  setData((prev) => (prev ? { ...prev, doctor: updated } : prev))
                }
              />
              <div id="activity">
                <ActivityTimeline events={data.recentActivity} title="Daily Activity" />
              </div>
            </div>
          </div>
        </>
      ) : null}
    </DashboardShell>
  );
}
