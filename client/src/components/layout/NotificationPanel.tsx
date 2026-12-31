import { useState } from 'react';
import { Bell, X } from 'lucide-react';
import type { ActivityEvent } from '@/types/dashboard';
import { formatRelativeTime } from '@/utils/formatters';

export function NotificationPanel({ notifications }: { notifications: ActivityEvent[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Toggle notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-orbit-border bg-orbit-elevated/60 text-orbit-muted transition hover:border-orbit-mint/40 hover:text-orbit-ice cursor-pointer"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {notifications.length > 0 && (
          <span
            aria-hidden="true"
            className="absolute right-2 top-2 h-2 w-2 rounded-full bg-orbit-mint"
          />
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Notifications"
          className="absolute right-0 z-40 mt-2 w-80 rounded-2xl border border-orbit-border bg-orbit-surface p-4 shadow-2xl shadow-black/50"
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-orbit-mint">
              Updates ({notifications.length})
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
              className="rounded p-1 text-orbit-muted hover:text-orbit-ice cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {notifications.length === 0 ? (
            <p className="py-4 text-center text-xs text-orbit-muted">You are all caught up.</p>
          ) : (
            <ul className="max-h-64 space-y-2.5 overflow-auto pr-1">
              {notifications.slice(0, 5).map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-orbit-border/60 bg-orbit-elevated/40 p-2.5"
                >
                  <p className="text-xs font-medium capitalize text-orbit-ice">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-orbit-muted">{item.description}</p>
                  <p className="mt-1 text-[10px] text-orbit-muted/80">
                    {formatRelativeTime(item.timestamp)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
