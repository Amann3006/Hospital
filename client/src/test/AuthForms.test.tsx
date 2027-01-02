import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/context/authContextObject';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';

const anonAuth: AuthContextValue = {
  user: null,
  role: null,
  isAuthenticated: false,
  isLoading: false,
  sessionError: null,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  retrySession: vi.fn(),
};

describe('Authentication screens', () => {
  it('toggles password visibility on LoginPage', async () => {
    const user = userEvent.setup();
    render(
      <AuthContext.Provider value={anonAuth}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('validates name, password strength, and confirm password match on RegisterPage', async () => {
    const registerSpy = vi.fn();
    const user = userEvent.setup();
    render(
      <AuthContext.Provider value={{ ...anonAuth, register: registerSpy }}>
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    await user.type(screen.getByLabelText('Full Name'), 'Aarav Mehta');
    await user.type(screen.getByLabelText('Email Address'), 'aarav@example.com');
    await user.type(screen.getByLabelText('Password'), 'StrongPass1!');
    expect(screen.getByText('Very strong')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Confirm Password'), 'Mismatch1!');
    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match');
    expect(registerSpy).not.toHaveBeenCalled();
  });
});
