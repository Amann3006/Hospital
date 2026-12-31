import { CalendarX } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import type { StatusFilter } from '@/hooks/useDashboardFilters';
import type { Appointment, AppointmentStatus } from '@/types/appointment';
import type { UserRole } from '@/types/auth';
import { AppointmentCard } from './AppointmentCard';
import { AppointmentFilters } from './AppointmentFilters';

export interface AppointmentSectionProps {
  id?: string;
  title: string;
  subtitle?: string;
  appointments: Appointment[];
  viewerRole: UserRole;
  statusFilter: StatusFilter;
  onStatusFilterChange: (status: StatusFilter) => void;
  busyId?: string | null;
  onReschedule?: (appointment: Appointment) => void;
  onCancel?: (appointmentId: string) => void;
  onStatusChange?: (appointmentId: string, status: AppointmentStatus) => void;
  headerAction?: React.ReactNode;
}

export function AppointmentSection({
  id = 'appointments',
  title,
  subtitle,
  appointments,
  viewerRole,
  statusFilter,
  onStatusFilterChange,
  busyId,
  onReschedule,
  onCancel,
  onStatusChange,
  headerAction,
}: AppointmentSectionProps) {
  return (
    <section
      id={id}
      className="space-y-4 rounded-2xl border border-orbit-border/80 bg-orbit-surface/85 p-5 shadow-lg shadow-black/20"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-orbit-ice">{title}</h2>
          {subtitle && <p className="text-xs text-orbit-muted">{subtitle}</p>}
        </div>
        {headerAction}
      </div>

      <AppointmentFilters value={statusFilter} onChange={onStatusFilterChange} />

      {appointments.length === 0 ? (
        <EmptyState
          title="No matching appointments"
          description="Try switching the status tab or clearing your search query."
          icon={<CalendarX className="h-5 w-5" aria-hidden="true" />}
        />
      ) : (
        <div className="space-y-3">
          {appointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointment={appointment}
              viewerRole={viewerRole}
              busyId={busyId}
              onReschedule={onReschedule}
              onCancel={onCancel}
              onStatusChange={onStatusChange}
            />
          ))}
        </div>
      )}
    </section>
  );
}
