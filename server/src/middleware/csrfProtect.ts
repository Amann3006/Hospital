import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from '../config/cookie.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function tokensMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

function isAllowedOrigin(req: Request, origin: string): boolean {
  const requestOrigin = `${req.protocol}://${req.get('host')}`;
  if (origin === requestOrigin) {
    return true;
  }
  return env.CORS_ORIGINS.includes(origin);
}

export function csrfProtect(req: Request, _res: Response, next: NextFunction): void {
  if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  // Validate Origin header whenever browser includes it
  const origin = req.header('origin');
  if (origin && !isAllowedOrigin(req, origin)) {
    next(new AppError('Cross-origin request denied', 403, 'CSRF_ORIGIN_DENIED'));
    return;
  }

  // Require matching double-submit CSRF token on any cookie-authenticated mutation
  const authCookie = req.cookies?.[AUTH_COOKIE_NAME];
  if (!authCookie) {
    next();
    return;
  }

  const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME];
  const csrfHeader = req.header(CSRF_HEADER_NAME);

  if (
    typeof csrfCookie !== 'string' ||
    typeof csrfHeader !== 'string' ||
    !csrfCookie ||
    !csrfHeader ||
    !tokensMatch(csrfCookie, csrfHeader)
  ) {
    next(new AppError('Missing or invalid CSRF token', 403, 'CSRF_INVALID'));
    return;
  }

  next();
}
