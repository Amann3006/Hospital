import type { Request, Response } from 'express';
import {
  clearSessionCookies,
  CSRF_COOKIE_NAME,
  generateCsrfToken,
  getCsrfCookieOptions,
  issueSessionCookies,
} from '../config/cookie.js';
import {
  getUserProfile,
  loginUser,
  registerUser,
  revokeUserSessions,
} from '../services/auth.service.js';
import { UnauthorizedError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.js';

export async function register(req: Request, res: Response): Promise<void> {
  const { user, token } = await registerUser(req.body as RegisterInput);
  issueSessionCookies(res, token);
  sendSuccess(res, 201, { user }, 'User registered successfully');
}

export async function login(req: Request, res: Response): Promise<void> {
  const { user, token } = await loginUser(req.body as LoginInput);
  issueSessionCookies(res, token);
  sendSuccess(res, 200, { user }, 'Login successful');
}

export async function logout(req: Request, res: Response): Promise<void> {
  if (req.user) {
    await revokeUserSessions(req.user.sub);
  }
  clearSessionCookies(res);
  sendSuccess(res, 200, { loggedOut: true }, 'Logged out successfully');
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  // Ensure CSRF cookie exists on restored sessions
  if (!req.cookies?.[CSRF_COOKIE_NAME]) {
    res.cookie(CSRF_COOKIE_NAME, generateCsrfToken(), getCsrfCookieOptions());
  }
  const user = await getUserProfile(req.user.sub);
  sendSuccess(res, 200, { user });
}
