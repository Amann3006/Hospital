import type { StatusFilter } from '@/hooks/useDashboardFilters';

const OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export interface AppointmentFiltersProps {
  value: StatusFilter;
  onChange: (status: StatusFilter) => void;
}

export function AppointmentFilters({ value, onChange }: AppointmentFiltersProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter appointments by status"
      className="flex flex-wrap gap-1.5"
    >
      {OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              selected
                ? 'bg-orbit-mint text-orbit-navy font-semibold'
                : 'border border-orbit-border bg-orbit-navy/60 text-orbit-muted hover:border-orbit-mint/40 hover:text-orbit-ice'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
