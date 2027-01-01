import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { DashboardSkeleton } from '@/components/common/Skeleton';
import { useAuth } from '@/hooks/useAuth';
import { ROLE_HOME_PATH } from '@/utils/navigation';

export function PublicRoute({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl p-6">
        <DashboardSkeleton />
      </div>
    );
  }

  if (isAuthenticated && user) {
    return <Navigate to={ROLE_HOME_PATH[user.role]} replace />;
  }

  return <>{children}</>;
}
