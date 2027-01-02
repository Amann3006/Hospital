import { Loader2, RefreshCw } from 'lucide-react';

export interface LoaderProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<LoaderProps['size']>, string> = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

export function Loader({ label = 'Loading...', size = 'md', className = '' }: LoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center justify-center gap-2 text-xs text-orbit-muted ${className}`}
    >
      <Loader2 className={`animate-spin text-orbit-mint ${SIZE_CLASSES[size]}`} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function InlineRefreshBadge({ label = 'Syncing...' }: { label?: string }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-1.5 rounded-full border border-orbit-mint/30 bg-orbit-mint/10 px-2.5 py-1 text-[11px] font-medium text-orbit-mint-soft"
    >
      <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
      {label}
    </span>
  );
}
