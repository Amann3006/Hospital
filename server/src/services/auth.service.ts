import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { UserModel } from '../models/user.model.js';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/AppError.js';
import { signAuthToken } from '../utils/token.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.js';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: 'patient' | 'doctor' | 'admin';
  phone?: string;
  dateOfBirth?: string;
  createdAt: Date;
}

function toSafeUser(user: {
  _id: unknown;
  name: string;
  email: string;
  role: 'patient' | 'doctor' | 'admin';
  phone?: string;
  dateOfBirth?: string;
  createdAt: Date;
}): SafeUser {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    ...(user.phone ? { phone: user.phone } : {}),
    ...(user.dateOfBirth ? { dateOfBirth: user.dateOfBirth } : {}),
    createdAt: user.createdAt,
  };
}

export async function registerUser(
  input: RegisterInput,
): Promise<{ user: SafeUser; token: string }> {
  const existing = await UserModel.findOne({ email: input.email }).lean();
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const hashedPassword = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);

  const user = await UserModel.create({
    name: input.name,
    email: input.email,
    password: hashedPassword,
    role: 'patient',
    phone: input.phone,
    dateOfBirth: input.dateOfBirth,
  });

  const token = signAuthToken({
    sub: String(user._id),
    email: user.email,
    role: user.role,
  });

  return { user: toSafeUser(user), token };
}

export async function loginUser(input: LoginInput): Promise<{ user: SafeUser; token: string }> {
  const user = await UserModel.findOne({ email: input.email }).select('+password');
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password);
  if (!passwordMatches) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const token = signAuthToken({
    sub: String(user._id),
    email: user.email,
    role: user.role,
  });

  return { user: toSafeUser(user), token };
}

export async function getUserProfile(userId: string): Promise<SafeUser> {
  const user = await UserModel.findById(userId).lean();
  if (!user) {
    throw new NotFoundError('User not found');
  }
  return toSafeUser(user);
}
