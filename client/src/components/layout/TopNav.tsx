import { Menu } from 'lucide-react';
import type { AuthUser } from '@/types/auth';
import type { ActivityEvent } from '@/types/dashboard';
import { SearchInput } from '../common/SearchInput';
import { NotificationPanel } from './NotificationPanel';
import { UserProfileMenu } from './UserProfileMenu';

export interface TopNavProps {
  user: AuthUser;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  notifications: ActivityEvent[];
  onOpenMobileMenu: () => void;
  onLogout: () => void;
}

export function TopNav({
  user,
  searchQuery,
  onSearchChange,
  notifications,
  onOpenMobileMenu,
  onLogout,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-orbit-border/80 bg-orbit-navy/85 px-4 py-3 backdrop-blur sm:px-6">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-orbit-border bg-orbit-elevated/60 text-orbit-muted hover:text-orbit-ice lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <SearchInput
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Search doctors, departments, or appointments..."
          ariaLabel="Search dashboard"
          className="w-full max-w-md"
        />
      </div>

      <div className="flex items-center gap-2.5">
        <NotificationPanel notifications={notifications} />
        <UserProfileMenu user={user} onLogout={onLogout} />
      </div>
    </header>
  );
}
