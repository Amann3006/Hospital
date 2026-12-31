import type { StatusCounts } from '@/types/dashboard';

const SEGMENTS: { key: keyof StatusCounts; label: string; color: string }[] = [
  { key: 'scheduled', label: 'Scheduled', color: 'bg-sky-400' },
  { key: 'confirmed', label: 'Confirmed', color: 'bg-orbit-mint' },
  { key: 'completed', label: 'Completed', color: 'bg-emerald-400' },
  { key: 'cancelled', label: 'Cancelled', color: 'bg-red-400' },
];

export function StatusBreakdownBar({ counts }: { counts: StatusCounts }) {
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return (
    <section
      aria-label="Appointment status breakdown"
      className="rounded-2xl border border-orbit-border/80 bg-orbit-surface/85 p-5 shadow-lg shadow-black/20"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-orbit-ice">Appointment Status Mix</h2>
        <span className="text-xs text-orbit-muted">{total} total</span>
      </div>

      <div className="flex h-3 w-full overflow-hidden rounded-full bg-orbit-navy">
        {total === 0 ? (
          <div className="h-full w-full bg-orbit-elevated" />
        ) : (
          SEGMENTS.map((seg) => {
            const pct = (counts[seg.key] / total) * 100;
            if (pct === 0) return null;
            return (
              <div
                key={seg.key}
                style={{ width: `${pct}%` }}
                className={`${seg.color} transition-all duration-300`}
                title={`${seg.label}: ${counts[seg.key]}`}
              />
            );
          })
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SEGMENTS.map((seg) => (
          <div key={seg.key} className="flex items-center gap-2 text-xs">
            <span className={`h-2.5 w-2.5 rounded-full ${seg.color}`} aria-hidden="true" />
            <span className="text-orbit-muted">{seg.label}</span>
            <span className="ml-auto font-semibold text-orbit-ice">{counts[seg.key]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
