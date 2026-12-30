import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';

export type UserRole = 'patient' | 'doctor' | 'admin';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.email !== 'string' ||
    !['patient', 'doctor', 'admin'].includes(String(decoded.role))
  ) {
    throw new Error('Malformed token payload');
  }

  return {
    sub: decoded.sub,
    email: decoded.email,
    role: decoded.role as UserRole,
  };
}
