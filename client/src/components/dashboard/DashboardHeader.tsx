import type { ReactNode } from 'react';

export interface DashboardHeaderProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function DashboardHeader({ eyebrow, title, subtitle, action }: DashboardHeaderProps) {
  return (
    <section
      id="overview"
      className="flex flex-col gap-4 rounded-2xl border border-orbit-border/80 bg-gradient-to-br from-orbit-surface via-orbit-surface to-orbit-elevated/80 p-6 shadow-xl shadow-black/25 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-orbit-mint">
          {eyebrow}
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-orbit-ice sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-orbit-muted">{subtitle}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </section>
  );
}
