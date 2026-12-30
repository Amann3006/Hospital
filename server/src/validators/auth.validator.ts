import { z } from 'zod';
import {
  calendarDateSchema,
  emailSchema,
  passwordSchema,
  phoneSchema,
} from './common.validator.js';

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters long')
      .max(100, 'Name must be at most 100 characters long'),
    email: emailSchema,
    password: passwordSchema,
    phone: phoneSchema.optional(),
    dateOfBirth: calendarDateSchema.optional(),
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'Password is required'),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
