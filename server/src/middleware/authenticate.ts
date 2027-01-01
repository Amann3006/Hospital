import type { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE_NAME, clearSessionCookies } from '../config/cookie.js';
import { UserModel } from '../models/user.model.js';
import { ForbiddenError, UnauthorizedError } from '../utils/AppError.js';
import { verifyAuthToken, type AuthenticatedUser } from '../utils/token.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  const token =
    typeof cookieToken === 'string' && cookieToken.trim().length > 0 ? cookieToken.trim() : null;

  if (!token) {
    next(new UnauthorizedError('Authentication required'));
    return;
  }

  try {
    const claims = verifyAuthToken(token);

    // Database remains the source of truth for account existence, status, role, and revocation
    const user = await UserModel.findById(claims.sub)
      .select('email role isActive tokenVersion')
      .lean();

    if (!user) {
      clearSessionCookies(res);
      next(new UnauthorizedError('Account no longer exists'));
      return;
    }

    if (user.isActive === false) {
      clearSessionCookies(res);
      next(new ForbiddenError('Account has been disabled'));
      return;
    }

    if ((user.tokenVersion ?? 0) !== claims.tv) {
      clearSessionCookies(res);
      next(new UnauthorizedError('Session has been revoked. Please sign in again.'));
      return;
    }

    req.user = {
      sub: String(user._id),
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    next(error);
  }
}
