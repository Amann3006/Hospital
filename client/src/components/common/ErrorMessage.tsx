import { AlertTriangle, Clock, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import type { ApiErrorKind, ClassifiedApiError } from '@/utils/errors';
import { Button } from './Button';

export interface ErrorMessageProps {
  error: ClassifiedApiError | string;
  title?: string;
  onRetry?: () => void;
  retrying?: boolean;
  variant?: 'panel' | 'inline';
  className?: string;
}

const KIND_TITLES: Partial<Record<ApiErrorKind, string>> = {
  network: 'Connection Error',
  timeout: 'Request Timed Out',
  unauthorized: 'Session Expired',
  forbidden: 'Access Denied',
  not_found: 'Resource Not Found',
  conflict: 'Scheduling Conflict',
  validation: 'Invalid Request',
  rate_limited: 'Too Many Requests',
  server: 'Server Error',
};

function renderIcon(kind: ApiErrorKind) {
  switch (kind) {
    case 'network':
      return <WifiOff className="h-5 w-5 text-red-300" aria-hidden="true" />;
    case 'timeout':
      return <Clock className="h-5 w-5 text-amber-300" aria-hidden="true" />;
    case 'unauthorized':
    case 'forbidden':
      return <ShieldAlert className="h-5 w-5 text-red-300" aria-hidden="true" />;
    default:
      return <AlertTriangle className="h-5 w-5 text-red-300" aria-hidden="true" />;
  }
}

export function ErrorMessage({
  error,
  title,
  onRetry,
  retrying = false,
  variant = 'panel',
  className = '',
}: ErrorMessageProps) {
  const kind: ApiErrorKind = typeof error === 'string' ? 'unknown' : error.kind;
  const message = typeof error === 'string' ? error : error.message;
  const canRetry = typeof error === 'string' ? true : error.retryable;
  const heading = title ?? KIND_TITLES[kind] ?? 'Unable to load data';

  if (variant === 'inline') {
    return (
      <div
        role="alert"
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orbit-danger/40 bg-orbit-danger/10 px-4 py-2.5 text-xs text-red-300 ${className}`}
      >
        <span>{message}</span>
        {onRetry && canRetry && (
          <Button size="sm" variant="secondary" onClick={onRetry} isLoading={retrying}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center rounded-2xl border border-orbit-danger/40 bg-orbit-surface p-6 text-center ${className}`}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-orbit-danger/30 bg-orbit-danger/10">
        {renderIcon(kind)}
      </div>
      <h2 className="text-sm font-semibold text-orbit-ice">{heading}</h2>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-red-300">{message}</p>
      {onRetry && (
        <Button className="mt-4" variant="secondary" onClick={onRetry} isLoading={retrying}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}
