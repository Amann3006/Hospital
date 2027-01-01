import { useState, type FormEvent } from 'react';
import { Activity, Eye, EyeOff, ShieldCheck, Stethoscope, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { InputField } from '@/components/forms/InputField';
import { useAuth } from '@/hooks/useAuth';
import { extractApiErrorMessage } from '@/utils/errors';
import { ROLE_HOME_PATH } from '@/utils/navigation';

const DEMO_ACCOUNTS = [
  { label: 'Patient', email: 'aarav.mehta@example.com', icon: User },
  { label: 'Doctor', email: 'ananya.rao@mediorbit.dev', icon: Stethoscope },
  { label: 'Admin', email: 'admin@mediorbit.dev', icon: ShieldCheck },
];

export function LoginPage() {
  const { login, sessionError } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const user = await login({ email: email.trim(), password });
      navigate(ROLE_HOME_PATH[user.role], { replace: true });
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-orbit-border/80 bg-orbit-surface/85 shadow-2xl shadow-black/50 backdrop-blur lg:grid-cols-2">
        <section className="flex flex-col justify-between bg-gradient-to-br from-orbit-elevated/90 via-orbit-surface to-orbit-navy p-8 lg:p-10">
          <div>
            <div className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-orbit-mint/30 bg-orbit-mint/10 px-3.5 py-1.5 text-xs font-semibold text-orbit-mint-soft">
              <Activity className="h-4 w-4 text-orbit-mint" aria-hidden="true" />
              MediOrbit Healthcare OS
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-orbit-ice sm:text-4xl">
              Coordinated hospital care, <span className="text-orbit-mint">reimagined.</span>
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-orbit-muted">
              Secured with HTTP-only JWT cookies, CSRF protection, and strict role-based access
              control across Patient, Doctor, and Admin workspaces.
            </p>
          </div>

          <div className="mt-8 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-orbit-muted">
              Quick-fill seeded accounts (password: <code>MediOrbit123</code>)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acct) => {
                const Icon = acct.icon;
                return (
                  <button
                    key={acct.label}
                    type="button"
                    onClick={() => {
                      setEmail(acct.email);
                      setPassword('MediOrbit123');
                      setError('');
                    }}
                    className="flex flex-col items-center gap-1.5 rounded-xl border border-orbit-border bg-orbit-navy/70 px-2 py-2.5 text-xs font-medium text-orbit-ice transition hover:border-orbit-mint/50 hover:text-orbit-mint-soft cursor-pointer"
                  >
                    <Icon className="h-4 w-4 text-orbit-mint" aria-hidden="true" />
                    {acct.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="p-8 lg:p-10">
          <h2 className="text-xl font-semibold text-orbit-ice">Sign in to MediOrbit</h2>
          <p className="mt-1 text-sm text-orbit-muted">
            Access your Patient, Doctor, or Administrator dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <InputField
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            <div className="relative">
              <InputField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-[31px] text-orbit-muted transition hover:text-orbit-ice cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {(error || sessionError) && (
              <p
                role="alert"
                className="rounded-xl border border-orbit-danger/40 bg-orbit-danger/10 px-3 py-2 text-xs text-red-300"
              >
                {error || sessionError}
              </p>
            )}

            <Button type="submit" size="lg" className="w-full" isLoading={submitting}>
              Sign In
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-orbit-muted">
            New patient?{' '}
            <Link to="/register" className="font-semibold text-orbit-mint hover:underline">
              Create an account
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
