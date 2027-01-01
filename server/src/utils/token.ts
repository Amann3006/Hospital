import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';

export type UserRole = 'patient' | 'doctor' | 'admin';

export const JWT_ALGORITHM = 'HS256' as const;
export const JWT_ISSUER = 'mediorbit-api';
export const JWT_AUDIENCE = 'mediorbit-client';

export interface AuthTokenClaims {
  sub: string;
  role: UserRole;
  tv: number;
}

export interface AuthenticatedUser {
  sub: string;
  email: string;
  role: UserRole;
}

export function signAuthToken(claims: AuthTokenClaims): string {
  const options: SignOptions = {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  };
  return jwt.sign(claims, env.JWT_SECRET, options);
}

export function verifyAuthToken(token: string): AuthTokenClaims {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    !['patient', 'doctor', 'admin'].includes(String(decoded.role)) ||
    typeof decoded.tv !== 'number' ||
    !Number.isInteger(decoded.tv) ||
    decoded.tv < 0
  ) {
    throw new jwt.JsonWebTokenError('Malformed token claims');
  }

  return {
    sub: decoded.sub,
    role: decoded.role as UserRole,
    tv: decoded.tv,
  };
}
