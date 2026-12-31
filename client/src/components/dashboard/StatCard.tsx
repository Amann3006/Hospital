import type { LucideIcon } from 'lucide-react';

export interface StatCardItem {
  id: string;
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  accent?: 'mint' | 'info' | 'success' | 'warning' | 'danger';
}

const ACCENT_STYLES: Record<NonNullable<StatCardItem['accent']>, string> = {
  mint: 'bg-orbit-mint/12 text-orbit-mint border-orbit-mint/25',
  info: 'bg-orbit-info/12 text-sky-300 border-sky-400/25',
  success: 'bg-orbit-success/12 text-emerald-300 border-emerald-400/25',
  warning: 'bg-orbit-warning/12 text-amber-300 border-amber-400/25',
  danger: 'bg-orbit-danger/12 text-red-300 border-red-400/25',
};

export function StatCard({ item }: { item: StatCardItem }) {
  const Icon = item.icon;
  const accentClass = ACCENT_STYLES[item.accent ?? 'mint'];

  return (
    <article className="group rounded-2xl border border-orbit-border/80 bg-orbit-surface/85 p-5 shadow-lg shadow-black/20 transition hover:border-orbit-mint/40">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wider text-orbit-muted">
          {item.label}
        </p>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${accentClass}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-orbit-ice">{item.value}</p>
      {item.hint && <p className="mt-1 text-xs text-orbit-muted">{item.hint}</p>}
    </article>
  );
}
