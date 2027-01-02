import { useMemo, useState } from 'react';
import { Building2, Calendar, Stethoscope, Users } from 'lucide-react';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { InlineRefreshBadge } from '@/components/common/Loader';
import { DashboardSkeleton } from '@/components/common/Skeleton';
import { ActivityTimeline } from '@/components/dashboard/ActivityTimeline';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { StatisticsGrid } from '@/components/dashboard/StatisticsGrid';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { CreateDoctorModal } from '@/features/admin/CreateDoctorModal';
import { DepartmentBreakdown } from '@/features/admin/DepartmentBreakdown';
import { DoctorManagementTable } from '@/features/admin/DoctorManagementTable';
import { PatientOverviewTable } from '@/features/admin/PatientOverviewTable';
import { AppointmentSection } from '@/features/appointments/AppointmentSection';
import { StatusBreakdownBar } from '@/features/patient/StatusBreakdownBar';
import { useAppointments } from '@/hooks/useAppointments';
import { useAuth } from '@/hooks/useAuth';
import { useDashboard } from '@/hooks/useDashboard';
import { useDashboardFilters } from '@/hooks/useDashboardFilters';
import { useDebounce } from '@/hooks/useDebounce';
import { useDoctors } from '@/hooks/useDoctors';
import type { AppointmentStatus } from '@/types/appointment';
import type { Doctor } from '@/types/doctor';
import { extractApiErrorMessage } from '@/utils/errors';
import { getDoctorName, getPatientName } from '@/utils/formatters';

export function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { data, isLoading, isRefreshing, error, refresh } = useDashboard('admin');
  const { appointments, updateAppointmentStatus, cancelAppointment } = useAppointments();
  const { doctors, updateDoctor } = useDoctors();
  const { searchQuery, setSearchQuery, statusFilter, setStatusFilter } = useDashboardFilters();
  const debouncedSearch = useDebounce(searchQuery, 200).trim().toLowerCase();

  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addDoctorOpen, setAddDoctorOpen] = useState(false);

  const filteredDoctors = useMemo(() => {
    const source = data ? doctors : [];
    if (!debouncedSearch) return source;
    return source.filter(
      (d) =>
        d.name.toLowerCase().includes(debouncedSearch) ||
        d.department.toLowerCase().includes(debouncedSearch) ||
        d.email.toLowerCase().includes(debouncedSearch),
    );
  }, [data, doctors, debouncedSearch]);

  const filteredAppointments = useMemo(() => {
    const source = data ? appointments : [];
    return source.filter((appt) => {
      const matchesStatus = statusFilter === 'all' || appt.status === statusFilter;
      const matchesSearch =
        !debouncedSearch ||
        getPatientName(appt.patient).toLowerCase().includes(debouncedSearch) ||
        getDoctorName(appt.doctor).toLowerCase().includes(debouncedSearch) ||
        appt.department.toLowerCase().includes(debouncedSearch);
      return matchesStatus && matchesSearch;
    });
  }, [data, appointments, statusFilter, debouncedSearch]);

  const handleToggleDoctor = async (doctor: Doctor) => {
    setBusyId(doctor._id);
    setActionError('');
    try {
      await updateDoctor(doctor._id, { isAvailable: !doctor.isAvailable });
      await refresh();
    } catch (err) {
      setActionError(extractApiErrorMessage(err, 'Unable to update doctor availability'));
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (appointmentId: string, status: AppointmentStatus) => {
    setBusyId(appointmentId);
    setActionError('');
    try {
      await updateAppointmentStatus(appointmentId, status);
      await refresh();
    } catch (err) {
      setActionError(extractApiErrorMessage(err, 'Unable to update appointment status'));
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (appointmentId: string) => {
    setBusyId(appointmentId);
    setActionError('');
    try {
      await cancelAppointment(appointmentId, 'Cancelled by administrator');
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
            eyebrow="Hospital Administration"
            title="Operations Command Center"
            subtitle="Monitor registrations, clinical availability, department demand, and live appointments across MediOrbit."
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
                id: 'patients',
                label: 'Registered Patients',
                value: data.stats.totalPatients,
                hint: 'Active user accounts',
                icon: Users,
                accent: 'mint',
              },
              {
                id: 'doctors',
                label: 'Total Doctors',
                value: data.stats.totalDoctors,
                hint: `${data.stats.availableDoctors} accepting bookings`,
                icon: Stethoscope,
                accent: 'info',
              },
              {
                id: 'appointments',
                label: 'Total Appointments',
                value: data.stats.totalAppointments,
                hint: `${data.stats.activeAppointments} active`,
                icon: Calendar,
                accent: 'success',
              },
              {
                id: 'departments',
                label: 'Departments',
                value: data.stats.departments,
                hint: 'Active clinical units',
                icon: Building2,
                accent: 'warning',
              },
            ]}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <DepartmentBreakdown departments={data.departments} />
            <StatusBreakdownBar counts={data.countsByStatus} />
          </div>

          <DoctorManagementTable
            doctors={filteredDoctors}
            busyId={busyId}
            onToggleAvailability={(doc) => void handleToggleDoctor(doc)}
            onAddDoctor={() => setAddDoctorOpen(true)}
          />

          <PatientOverviewTable patients={data.patients} />

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <AppointmentSection
                title="Appointment Monitoring"
                subtitle="System-wide bookings and status controls"
                appointments={filteredAppointments}
                viewerRole="admin"
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                busyId={busyId}
                onStatusChange={(id, status) => void handleStatusChange(id, status)}
                onCancel={(id) => void handleCancel(id)}
              />
            </div>
            <ActivityTimeline events={data.recentActivity} title="System Activity" />
          </div>

          <CreateDoctorModal
            open={addDoctorOpen}
            onClose={() => setAddDoctorOpen(false)}
            onCreated={refresh}
          />
        </>
      ) : null}
    </DashboardShell>
  );
}
