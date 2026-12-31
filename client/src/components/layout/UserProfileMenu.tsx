import { useState } from 'react';
import { ChevronDown, LogOut, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '@/types/auth';
import { ROLE_LABELS } from '@/utils/navigation';

export function UserProfileMenu({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="User profile menu"
        className="flex items-center gap-2.5 rounded-xl border border-orbit-border bg-orbit-elevated/60 px-2.5 py-1.5 text-left transition hover:border-orbit-mint/40 cursor-pointer"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orbit-mint/20 text-xs font-semibold text-orbit-mint-soft">
          {initials || 'MO'}
        </span>
        <div className="hidden sm:block">
          <p className="max-w-[120px] truncate text-xs font-medium text-orbit-ice">{user.name}</p>
          <p className="text-[10px] text-orbit-muted">{ROLE_LABELS[user.role]}</p>
        </div>
        <ChevronDown className="h-3.5 w-3.5 text-orbit-muted" aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-60 rounded-2xl border border-orbit-border bg-orbit-surface p-3 shadow-2xl shadow-black/50">
          <div className="border-b border-orbit-border/70 pb-3">
            <p className="text-sm font-medium text-orbit-ice">{user.name}</p>
            <p className="truncate text-xs text-orbit-muted">{user.email}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-orbit-mint/12 px-2 py-0.5 text-[10px] font-medium capitalize text-orbit-mint-soft">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {user.role}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="mt-2 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-red-300 transition hover:bg-orbit-danger/15 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
