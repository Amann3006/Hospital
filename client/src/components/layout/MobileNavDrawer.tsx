import { Activity, LogOut, X } from 'lucide-react';
import type { UserRole } from '@/types/auth';
import { ROLE_LABELS, ROLE_NAV_ITEMS } from '@/utils/navigation';

export interface MobileNavDrawerProps {
  open: boolean;
  role: UserRole;
  activeSection: string;
  onClose: () => void;
  onSelectSection: (id: string) => void;
  onLogout: () => void;
}

export function MobileNavDrawer({
  open,
  role,
  activeSection,
  onClose,
  onSelectSection,
  onLogout,
}: MobileNavDrawerProps) {
  if (!open) return null;

  const navItems = ROLE_NAV_ITEMS[role];

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Mobile navigation"
        className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-orbit-border bg-orbit-navy p-5 shadow-2xl"
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-orbit-mint/40 bg-orbit-mint/12 text-orbit-mint">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-orbit-ice">
                Medi<span className="text-orbit-mint">Orbit</span>
              </p>
              <p className="text-[10px] uppercase tracking-wider text-orbit-muted">
                {ROLE_LABELS[role]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-orbit-muted hover:bg-orbit-elevated hover:text-orbit-ice cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onClose();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition cursor-pointer ${
                  isActive
                    ? 'border border-orbit-mint/30 bg-orbit-mint/12 text-orbit-mint-soft'
                    : 'text-orbit-muted hover:bg-orbit-elevated/60 hover:text-orbit-ice'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => {
            onClose();
            onLogout();
          }}
          className="mt-4 flex items-center gap-2.5 rounded-xl border border-orbit-border px-3 py-2.5 text-sm font-medium text-red-300 hover:bg-orbit-danger/10 cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign Out
        </button>
      </aside>
    </div>
  );
}
