import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/context/authContextObject';
import { RegisterPage } from '@/pages/RegisterPage';

describe('RegisterPage validation', () => {
  it('displays validation feedback for short name or weak password without calling API', async () => {
    const registerSpy = vi.fn();
    const authValue: AuthContextValue = {
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      register: registerSpy,
      logout: vi.fn(),
    };

    const user = userEvent.setup();
    render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    await user.type(screen.getByLabelText('Full Name'), 'A');
    await user.type(screen.getByLabelText('Email Address'), 'a@example.com');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(screen.getByRole('alert')).toHaveTextContent('at least 2 characters');
    expect(registerSpy).not.toHaveBeenCalled();
  });
});
