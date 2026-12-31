import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-orbit-border bg-orbit-elevated/25 px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-orbit-border bg-orbit-surface text-orbit-mint">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="text-sm font-semibold text-orbit-ice">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-orbit-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
