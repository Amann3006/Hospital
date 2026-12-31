import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Calendar, RefreshCw, Stethoscope, Users } from 'lucide-react';
import { Button } from '@/components/common/Button';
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
import { useAuth } from '@/hooks/useAuth';
import { useDashboardFilters } from '@/hooks/useDashboardFilters';
import { useDebounce } from '@/hooks/useDebounce';
import { appointmentService } from '@/services/appointmentService';
import { dashboardService } from '@/services/dashboardService';
import { doctorService } from '@/services/doctorService';
import type { AppointmentStatus } from '@/types/appointment';
import type { AdminDashboardData } from '@/types/dashboard';
import type { Doctor } from '@/types/doctor';
import { extractApiErrorMessage } from '@/utils/errors';
import { getDoctorName, getPatientName } from '@/utils/formatters';

export function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { searchQuery, setSearchQuery, statusFilter, setStatusFilter } = useDashboardFilters();
  const debouncedSearch = useDebounce(searchQuery, 200).trim().toLowerCase();

  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addDoctorOpen, setAddDoctorOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardService.getAdminDashboard();
      setData(response);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load admin overview'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    dashboardService
      .getAdminDashboard()
      .then((response) => {
        if (!cancelled) {
          setData(response);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, 'Failed to load admin overview'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredDoctors = useMemo(() => {
    if (!data) return [];
    if (!debouncedSearch) return data.doctors;
    return data.doctors.filter(
      (d) =>
        d.name.toLowerCase().includes(debouncedSearch) ||
        d.department.toLowerCase().includes(debouncedSearch) ||
        d.email.toLowerCase().includes(debouncedSearch),
    );
  }, [data, debouncedSearch]);

  const filteredAppointments = useMemo(() => {
    if (!data) return [];
    return data.appointments.filter((appt) => {
      const matchesStatus = statusFilter === 'all' || appt.status === statusFilter;
      const matchesSearch =
        !debouncedSearch ||
        getPatientName(appt.patient).toLowerCase().includes(debouncedSearch) ||
        getDoctorName(appt.doctor).toLowerCase().includes(debouncedSearch) ||
        appt.department.toLowerCase().includes(debouncedSearch);
      return matchesStatus && matchesSearch;
    });
  }, [data, statusFilter, debouncedSearch]);

  const handleToggleDoctor = async (doctor: Doctor) => {
    setBusyId(doctor._id);
    setActionError('');
    try {
      await doctorService.update(doctor._id, { isAvailable: !doctor.isAvailable });
      await loadDashboard();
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
      await appointmentService.update(appointmentId, { status });
      await loadDashboard();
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
      await appointmentService.cancel(appointmentId, 'Cancelled by administrator');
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
            eyebrow="Hospital Administration"
            title="Operations Command Center"
            subtitle="Monitor registrations, clinical availability, department demand, and live appointments across MediOrbit."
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
            onCreated={loadDashboard}
          />
        </>
      ) : null}
    </DashboardShell>
  );
}
