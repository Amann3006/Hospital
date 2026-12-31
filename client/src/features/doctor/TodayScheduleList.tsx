import { Clock3 } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { Appointment } from '@/types/appointment';
import { getPatientName } from '@/utils/formatters';

export function TodayScheduleList({
  appointments,
  today,
}: {
  appointments: Appointment[];
  today: string;
}) {
  return (
    <section className="rounded-2xl border border-orbit-border/80 bg-orbit-surface/85 p-5 shadow-lg shadow-black/20">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock3 className="h-4 w-4 text-orbit-mint" aria-hidden="true" />
          <h2 className="text-base font-semibold text-orbit-ice">Today&apos;s Queue</h2>
        </div>
        <span className="text-xs text-orbit-muted">{today}</span>
      </div>

      {appointments.length === 0 ? (
        <EmptyState
          title="No consultations today"
          description="Your upcoming schedule will update automatically when patients book."
        />
      ) : (
        <ul className="space-y-2.5">
          {appointments.map((appt) => (
            <li
              key={appt._id}
              className="flex items-center justify-between gap-3 rounded-xl border border-orbit-border/60 bg-orbit-navy/55 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-3">
                <span className="rounded-lg bg-orbit-mint/15 px-2.5 py-1 text-xs font-semibold text-orbit-mint-soft">
                  {appt.timeSlot}
                </span>
                <div>
                  <p className="text-sm font-medium text-orbit-ice">
                    {getPatientName(appt.patient)}
                  </p>
                  <p className="text-xs text-orbit-muted">{appt.reason}</p>
                </div>
              </div>
              <StatusBadge status={appt.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
