import { Calendar, Clock, Stethoscope, User } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { Appointment, AppointmentStatus } from '@/types/appointment';
import type { UserRole } from '@/types/auth';
import { formatShortDate, getDoctorName, getPatientName } from '@/utils/formatters';

export interface AppointmentCardProps {
  appointment: Appointment;
  viewerRole: UserRole;
  busyId?: string | null;
  onReschedule?: (appointment: Appointment) => void;
  onCancel?: (appointmentId: string) => void;
  onStatusChange?: (appointmentId: string, status: AppointmentStatus) => void;
}

export function AppointmentCard({
  appointment,
  viewerRole,
  busyId,
  onReschedule,
  onCancel,
  onStatusChange,
}: AppointmentCardProps) {
  const isBusy = busyId === appointment._id;
  const isActive = appointment.status === 'scheduled' || appointment.status === 'confirmed';
  const doctorName = getDoctorName(appointment.doctor);
  const patientName = getPatientName(appointment.patient);
  const displayDate = appointment.formattedDate ?? formatShortDate(appointment.appointmentDate);

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-orbit-border/75 bg-orbit-navy/55 p-4 transition hover:border-orbit-mint/35 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-orbit-ice">
            {viewerRole === 'patient' ? doctorName : patientName}
          </h3>
          <StatusBadge status={appointment.status} />
          <span className="rounded-md bg-orbit-elevated px-2 py-0.5 text-[11px] text-orbit-muted">
            {appointment.department}
          </span>
        </div>

        <p className="text-xs text-orbit-ice/85">{appointment.reason}</p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-orbit-muted">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-orbit-mint" aria-hidden="true" />
            {displayDate}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-orbit-mint" aria-hidden="true" />
            {appointment.timeSlot}
          </span>
          {viewerRole === 'admin' && (
            <span className="inline-flex items-center gap-1.5">
              <Stethoscope className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              {doctorName}
            </span>
          )}
          {viewerRole === 'doctor' && (
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              Patient visit
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {viewerRole !== 'patient' && appointment.status === 'scheduled' && onStatusChange && (
          <Button
            size="sm"
            variant="primary"
            isLoading={isBusy}
            onClick={() => onStatusChange(appointment._id, 'confirmed')}
          >
            Confirm
          </Button>
        )}
        {viewerRole !== 'patient' && isActive && onStatusChange && (
          <Button
            size="sm"
            variant="secondary"
            isLoading={isBusy}
            onClick={() => onStatusChange(appointment._id, 'completed')}
          >
            Complete
          </Button>
        )}
        {viewerRole === 'patient' && isActive && onReschedule && (
          <Button
            size="sm"
            variant="secondary"
            disabled={isBusy}
            onClick={() => onReschedule(appointment)}
          >
            Reschedule
          </Button>
        )}
        {isActive && onCancel && (
          <Button
            size="sm"
            variant="danger"
            isLoading={isBusy}
            onClick={() => onCancel(appointment._id)}
          >
            Cancel
          </Button>
        )}
      </div>
    </article>
  );
}
