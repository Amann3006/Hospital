import type { Request, Response } from 'express';
import { getUserProfile, loginUser, registerUser } from '../services/auth.service.js';
import { UnauthorizedError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.js';

export async function register(req: Request, res: Response): Promise<void> {
  const result = await registerUser(req.body as RegisterInput);
  sendSuccess(res, 201, result, 'User registered successfully');
}

export async function login(req: Request, res: Response): Promise<void> {
  const result = await loginUser(req.body as LoginInput);
  sendSuccess(res, 200, result, 'Login successful');
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const user = await getUserProfile(req.user.sub);
  sendSuccess(res, 200, { user });
}
