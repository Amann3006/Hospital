import { Activity } from 'lucide-react';

export function App() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-16">
      <section className="w-full max-w-2xl rounded-3xl border border-orbit-border/80 bg-orbit-surface/80 p-10 shadow-2xl shadow-black/40 backdrop-blur">
        <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-orbit-mint/30 bg-orbit-mint/10 px-4 py-1.5 text-sm font-medium text-orbit-mint-soft">
          <Activity className="h-4 w-4 text-orbit-mint" aria-hidden="true" />
          <span>MediOrbit Foundation</span>
        </div>

        <h1 className="text-4xl font-semibold tracking-tight text-orbit-ice sm:text-5xl">
          Intelligent Hospital Care &amp; Appointment Platform
        </h1>

        <p className="mt-4 max-w-xl text-base leading-relaxed text-orbit-muted">
          The sibling React + Vite + TypeScript frontend is initialized. Next phases will connect
          <code className="mx-1 rounded bg-orbit-elevated px-1.5 py-0.5 text-orbit-mint-soft">
            concurrently
          </code>
          , environment variables, and the Vite API proxy to the Express backend.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {['Patient Portal', 'Doctor Workspace', 'Admin Dashboard'].map((workspace) => (
            <div
              key={workspace}
              className="rounded-2xl border border-orbit-border/70 bg-orbit-elevated/60 p-4"
            >
              <p className="text-sm font-medium text-orbit-ice">{workspace}</p>
              <p className="mt-1 text-xs text-orbit-muted">Planned module</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
