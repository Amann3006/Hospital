import { Clock } from 'lucide-react';
import type { ActivityEvent } from '@/types/dashboard';
import { formatRelativeTime } from '@/utils/formatters';
import { EmptyState } from '../common/EmptyState';

const DOT_COLORS: Record<ActivityEvent['type'], string> = {
  scheduled: 'bg-sky-300 ring-sky-300/20',
  confirmed: 'bg-orbit-mint ring-orbit-mint/20',
  completed: 'bg-emerald-300 ring-emerald-300/20',
  cancelled: 'bg-red-300 ring-red-300/20',
};

export function ActivityTimeline({
  events,
  title = 'Recent Activity',
}: {
  events: ActivityEvent[];
  title?: string;
}) {
  return (
    <section
      id="timeline"
      className="rounded-2xl border border-orbit-border/80 bg-orbit-surface/85 p-5 shadow-lg shadow-black/20"
    >
      <div className="mb-4 flex items-center gap-2">
        <Clock className="h-4 w-4 text-orbit-mint" aria-hidden="true" />
        <h2 className="text-base font-semibold text-orbit-ice">{title}</h2>
      </div>

      {events.length === 0 ? (
        <EmptyState
          title="No activity yet"
          description="Your appointment updates and consultation records will appear here."
        />
      ) : (
        <ol className="relative space-y-4 border-l border-orbit-border/80 pl-5">
          {events.map((event) => (
            <li key={event.id} className="relative">
              <span
                className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ${DOT_COLORS[event.type] ?? DOT_COLORS.scheduled}`}
                aria-hidden="true"
              />
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium capitalize text-orbit-ice">{event.title}</p>
                <time className="shrink-0 text-[11px] text-orbit-muted">
                  {formatRelativeTime(event.timestamp)}
                </time>
              </div>
              <p className="mt-0.5 text-xs text-orbit-muted">{event.description}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
