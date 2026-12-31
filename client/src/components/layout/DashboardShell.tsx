import { useState, type ReactNode } from 'react';
import type { AuthUser } from '@/types/auth';
import type { ActivityEvent } from '@/types/dashboard';
import { MobileNavDrawer } from './MobileNavDrawer';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

export interface DashboardShellProps {
  user: AuthUser;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  notifications: ActivityEvent[];
  onLogout: () => void;
  children: ReactNode;
}

export function DashboardShell({
  user,
  searchQuery,
  onSearchChange,
  notifications,
  onLogout,
  children,
}: DashboardShellProps) {
  const [activeSection, setActiveSection] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectSection = (id: string) => {
    setActiveSection(id);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar
        role={user.role}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onLogout={onLogout}
      />

      <MobileNavDrawer
        open={mobileMenuOpen}
        role={user.role}
        activeSection={activeSection}
        onClose={() => setMobileMenuOpen(false)}
        onSelectSection={handleSelectSection}
        onLogout={onLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav
          user={user}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          notifications={notifications}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLogout={onLogout}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
