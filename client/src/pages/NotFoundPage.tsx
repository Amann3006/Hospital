import { Link } from 'react-router-dom';
import { Button } from '@/components/common/Button';

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="max-w-md rounded-2xl border border-orbit-border bg-orbit-surface p-8 text-center shadow-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-orbit-mint">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-orbit-ice">Page not found</h1>
        <p className="mt-2 text-sm text-orbit-muted">
          The route you requested does not exist in MediOrbit.
        </p>
        <Link to="/" className="mt-6 inline-block">
          <Button>Back to Dashboard</Button>
        </Link>
      </div>
    </main>
  );
}
