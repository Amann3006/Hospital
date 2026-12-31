import { Building2 } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import type { DepartmentStat } from '@/types/dashboard';

export function DepartmentBreakdown({ departments }: { departments: DepartmentStat[] }) {
  const maxTotal = Math.max(1, ...departments.map((d) => d.totalAppointments));

  return (
    <section
      id="departments"
      className="rounded-2xl border border-orbit-border/80 bg-orbit-surface/85 p-5 shadow-lg shadow-black/20"
    >
      <div className="mb-4 flex items-center gap-2">
        <Building2 className="h-4 w-4 text-orbit-mint" aria-hidden="true" />
        <h2 className="text-base font-semibold text-orbit-ice">Department Overview</h2>
      </div>

      {departments.length === 0 ? (
        <EmptyState
          title="No departments yet"
          description="Add doctors to populate hospital department analytics."
        />
      ) : (
        <div className="space-y-4">
          {departments.map((dept) => {
            const widthPct = Math.round((dept.totalAppointments / maxTotal) * 100);
            return (
              <div key={dept.department} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-orbit-ice">{dept.department}</span>
                  <span className="text-orbit-muted">
                    {dept.doctors} doctors · {dept.active} active · {dept.completed} completed
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-orbit-navy">
                  <div
                    style={{ width: `${Math.max(widthPct, dept.totalAppointments > 0 ? 8 : 0)}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-orbit-mint to-sky-400 transition-all duration-300"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
