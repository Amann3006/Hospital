import { useMemo, useState, type FormEvent } from 'react';
import { Activity, Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { InputField } from '@/components/forms/InputField';
import { useAuth } from '@/hooks/useAuth';
import { extractApiErrorMessage } from '@/utils/errors';
import { ROLE_HOME_PATH } from '@/utils/navigation';

function evaluatePasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) && password.length >= 10) score += 1;

  if (score <= 2) return { score, label: 'Weak', color: 'bg-red-400' };
  if (score === 3) return { score, label: 'Fair', color: 'bg-amber-400' };
  if (score === 4) return { score, label: 'Strong', color: 'bg-orbit-mint' };
  return { score, label: 'Very strong', color: 'bg-emerald-400' };
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError('Password must be at least 8 characters with upper, lower, and a number.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      // Public registration always creates a patient account on the server
      const user = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
      });
      navigate(ROLE_HOME_PATH[user.role], { replace: true });
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-orbit-border/80 bg-orbit-surface/90 p-8 shadow-2xl shadow-black/50">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-orbit-mint/40 bg-orbit-mint/12 text-orbit-mint">
            <Activity className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-base font-semibold text-orbit-ice">
            Medi<span className="text-orbit-mint">Orbit</span>
          </span>
        </div>

        <h1 className="text-2xl font-semibold text-orbit-ice">Create patient account</h1>
        <p className="mt-1 text-sm text-orbit-muted">
          Book appointments and track your care timeline securely.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <InputField
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Mehta"
            autoComplete="name"
            required
          />
          <InputField
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@example.com"
            autoComplete="email"
            required
          />
          <InputField
            label="Phone Number (optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 9876543210"
            autoComplete="tel"
          />

          <div className="relative">
            <InputField
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars (A-Z, a-z, 0-9)"
              autoComplete="new-password"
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

          {password && (
            <div className="space-y-1.5" aria-live="polite">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 flex-1 rounded-full transition ${
                      step <= strength.score ? strength.color : 'bg-orbit-navy'
                    }`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-orbit-muted">
                Password strength:{' '}
                <span className="font-medium text-orbit-ice">{strength.label}</span>
              </p>
            </div>
          )}

          <InputField
            label="Confirm Password"
            type={showPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            required
          />

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-orbit-danger/40 bg-orbit-danger/10 px-3 py-2 text-xs text-red-300"
            >
              {error}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" isLoading={submitting}>
            Register
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-orbit-muted">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-orbit-mint hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
