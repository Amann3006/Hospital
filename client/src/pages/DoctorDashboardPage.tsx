import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock3, RefreshCw, Users } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { DashboardSkeleton } from '@/components/common/Skeleton';
import { ActivityTimeline } from '@/components/dashboard/ActivityTimeline';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { StatisticsGrid } from '@/components/dashboard/StatisticsGrid';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { AppointmentSection } from '@/features/appointments/AppointmentSection';
import { AvailabilityManager } from '@/features/doctor/AvailabilityManager';
import { TodayScheduleList } from '@/features/doctor/TodayScheduleList';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardFilters } from '@/hooks/useDashboardFilters';
import { useDebounce } from '@/hooks/useDebounce';
import { appointmentService } from '@/services/appointmentService';
import { dashboardService } from '@/services/dashboardService';
import type { AppointmentStatus } from '@/types/appointment';
import type { DoctorDashboardData } from '@/types/dashboard';
import { extractApiErrorMessage } from '@/utils/errors';
import { getPatientName } from '@/utils/formatters';

export function DoctorDashboardPage() {
  const { user, logout } = useAuth();
  const { searchQuery, setSearchQuery, statusFilter, setStatusFilter } = useDashboardFilters();
  const debouncedSearch = useDebounce(searchQuery, 200).trim().toLowerCase();

  const [data, setData] = useState<DoctorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardService.getDoctorDashboard();
      setData(response);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load doctor workspace'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    dashboardService
      .getDoctorDashboard()
      .then((response) => {
        if (!cancelled) {
          setData(response);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, 'Failed to load doctor workspace'));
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
      const patientName = getPatientName(appt.patient).toLowerCase();
      const matchesSearch =
        !debouncedSearch ||
        patientName.includes(debouncedSearch) ||
        appt.reason.toLowerCase().includes(debouncedSearch) ||
        appt.appointmentDate.includes(debouncedSearch);
      return matchesStatus && matchesSearch;
    });
  }, [data, statusFilter, debouncedSearch]);

  const handleStatusChange = async (appointmentId: string, status: AppointmentStatus) => {
    setBusyId(appointmentId);
    setActionError('');
    try {
      await appointmentService.update(appointmentId, { status });
      await loadDashboard();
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
      await appointmentService.cancel(appointmentId, 'Cancelled by clinician');
      await loadDashboard();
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
            eyebrow="Doctor Workspace"
            title={data.doctor.name}
            subtitle={`${data.doctor.specialization} · ${data.doctor.department} — manage today's schedule, patient consultations, and availability.`}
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
