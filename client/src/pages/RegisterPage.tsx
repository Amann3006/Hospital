import { useState, type FormEvent } from 'react';
import { Activity } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { InputField } from '@/components/forms/InputField';
import { useAuth } from '@/hooks/useAuth';
import { extractApiErrorMessage } from '@/utils/errors';
import { ROLE_HOME_PATH } from '@/utils/navigation';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters with upper, lower, and a number.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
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

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <InputField
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Mehta"
            required
          />
          <InputField
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@example.com"
            required
          />
          <InputField
            label="Phone Number (optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 9876543210"
          />
          <InputField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min 8 chars (A-Z, a-z, 0-9)"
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
