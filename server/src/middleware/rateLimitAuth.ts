import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

function getClientKey(req: Request): string {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  return `${req.ip || 'unknown'}|${email}`;
}

export function authRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now();
  const key = getClientKey(req);
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, {
      count: 1,
      resetAt: now + env.AUTH_RATE_LIMIT_WINDOW_MS,
    });
    next();
    return;
  }

  if (existing.count >= env.AUTH_RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    next(
      new AppError(
        'Too many authentication attempts. Please try again later.',
        429,
        'TOO_MANY_REQUESTS',
      ),
    );
    return;
  }

  existing.count += 1;
  next();
}

export function resetAuthRateLimits(): void {
  buckets.clear();
}
