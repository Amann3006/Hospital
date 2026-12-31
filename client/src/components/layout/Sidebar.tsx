import { Activity, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { UserRole } from '@/types/auth';
import { ROLE_LABELS, ROLE_NAV_ITEMS } from '@/utils/navigation';

export interface SidebarProps {
  role: UserRole;
  activeSection: string;
  onSelectSection: (id: string) => void;
  onLogout: () => void;
}

export function Sidebar({ role, activeSection, onSelectSection, onLogout }: SidebarProps) {
  const navItems = ROLE_NAV_ITEMS[role];

  return (
    <aside
      aria-label={`${ROLE_LABELS[role]} navigation`}
      className="hidden w-64 shrink-0 flex-col border-r border-orbit-border/80 bg-orbit-navy/90 px-4 py-6 lg:flex"
    >
      <Link to="/" className="mb-8 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-orbit-mint/40 bg-orbit-mint/12 text-orbit-mint">
          <Activity className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-base font-semibold tracking-tight text-orbit-ice">
            Medi<span className="text-orbit-mint">Orbit</span>
          </p>
          <p className="text-[11px] font-medium uppercase tracking-wider text-orbit-muted">
            {ROLE_LABELS[role]}
          </p>
        </div>
      </Link>

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition cursor-pointer ${
                isActive
                  ? 'border border-orbit-mint/30 bg-orbit-mint/12 text-orbit-mint-soft'
                  : 'border border-transparent text-orbit-muted hover:bg-orbit-elevated/60 hover:text-orbit-ice'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-6 border-t border-orbit-border/70 pt-4">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-orbit-muted transition hover:bg-orbit-danger/10 hover:text-red-300 cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
