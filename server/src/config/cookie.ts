import { randomBytes } from 'node:crypto';
import type { CookieOptions, Response } from 'express';
import { env } from './env.js';

export const AUTH_COOKIE_NAME = 'mediorbit_auth';
export const CSRF_COOKIE_NAME = 'mediorbit_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

const UNIT_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export function parseDurationToMs(duration: string): number {
  const match = duration.match(/^(\d+)(s|m|h|d)$/);
  if (!match) {
    return 24 * 60 * 60 * 1000;
  }
  return Number(match[1]) * UNIT_MS[match[2]];
}

function baseCookieOptions(): CookieOptions {
  return {
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/',
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

export function getAuthCookieOptions(): CookieOptions {
  return {
    ...baseCookieOptions(),
    httpOnly: true,
    maxAge: parseDurationToMs(env.JWT_EXPIRES_IN),
  };
}

export function getClearAuthCookieOptions(): CookieOptions {
  return {
    ...baseCookieOptions(),
    httpOnly: true,
  };
}

export function getCsrfCookieOptions(): CookieOptions {
  return {
    ...baseCookieOptions(),
    httpOnly: false,
    maxAge: parseDurationToMs(env.JWT_EXPIRES_IN),
  };
}

export function getClearCsrfCookieOptions(): CookieOptions {
  return {
    ...baseCookieOptions(),
    httpOnly: false,
  };
}

export function generateCsrfToken(): string {
  return randomBytes(32).toString('hex');
}

export function issueSessionCookies(res: Response, jwtToken: string): string {
  const csrfToken = generateCsrfToken();
  res.cookie(AUTH_COOKIE_NAME, jwtToken, getAuthCookieOptions());
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
  return csrfToken;
}

export function clearSessionCookies(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());
  res.clearCookie(CSRF_COOKIE_NAME, getClearCsrfCookieOptions());
}
