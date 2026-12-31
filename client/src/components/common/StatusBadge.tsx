import type { AppointmentStatus } from '@/types/appointment';

const STATUS_STYLES: Record<AppointmentStatus, { label: string; classes: string; dot: string }> = {
  scheduled: {
    label: 'Scheduled',
    classes: 'border-orbit-info/35 bg-orbit-info/12 text-sky-300',
    dot: 'bg-sky-300',
  },
  confirmed: {
    label: 'Confirmed',
    classes: 'border-orbit-mint/35 bg-orbit-mint/12 text-orbit-mint-soft',
    dot: 'bg-orbit-mint',
  },
  completed: {
    label: 'Completed',
    classes: 'border-orbit-success/35 bg-orbit-success/12 text-emerald-300',
    dot: 'bg-emerald-300',
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'border-orbit-danger/35 bg-orbit-danger/12 text-red-300',
    dot: 'bg-red-300',
  },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.scheduled;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {style.label}
    </span>
  );
}
