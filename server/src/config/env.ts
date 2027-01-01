import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const configDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config();
dotenv.config({ path: path.resolve(configDir, '../../.env') });

const optionalBooleanSchema = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce
    .number()
    .int()
    .min(1, 'PORT must be >= 1')
    .max(65535, 'PORT must be <= 65535')
    .default(5000),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, 'MONGODB_URI is required')
    .refine(
      (value) => value.startsWith('mongodb://') || value.startsWith('mongodb+srv://'),
      'MONGODB_URI must start with mongodb:// or mongodb+srv://',
    ),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters long')
    .refine(
      (value) => !value.includes('replace-with-a-secure-random-secret'),
      'JWT_SECRET must be changed from the .env.example placeholder',
    ),
  JWT_EXPIRES_IN: z
    .string()
    .trim()
    .regex(/^\d+(s|m|h|d)$/, 'JWT_EXPIRES_IN must match format like 15m, 1h, or 7d')
    .default('1d'),
  CORS_ORIGIN: z.string().trim().min(1, 'CORS_ORIGIN is required').default('http://localhost:5173'),
  COOKIE_SECURE: optionalBooleanSchema,
  COOKIE_DOMAIN: z.string().trim().optional(),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1000).default(10),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .default(15 * 60 * 1000),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(14).default(10),
  JSON_BODY_LIMIT: z
    .string()
    .trim()
    .regex(/^\d+(b|kb|mb)$/i, 'JSON_BODY_LIMIT must look like 100kb or 1mb')
    .default('100kb'),
});

export type AppEnv = Omit<z.infer<typeof envSchema>, 'CORS_ORIGIN' | 'COOKIE_SECURE'> & {
  CORS_ORIGINS: string[];
  COOKIE_SECURE: boolean;
};

export function parseEnv(rawEnv: NodeJS.ProcessEnv): AppEnv {
  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  const { CORS_ORIGIN, COOKIE_SECURE, COOKIE_DOMAIN, ...rest } = parsed.data;
  const origins = CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error(
      'Invalid environment configuration:\n  - CORS_ORIGIN: at least one origin is required',
    );
  }

  if (rest.NODE_ENV === 'production' && origins.includes('*')) {
    throw new Error(
      'Invalid environment configuration:\n  - CORS_ORIGIN: wildcard "*" is not allowed in production',
    );
  }

  return {
    ...rest,
    COOKIE_DOMAIN: COOKIE_DOMAIN || undefined,
    COOKIE_SECURE: COOKIE_SECURE ?? rest.NODE_ENV === 'production',
    CORS_ORIGINS: origins,
  };
}

export const env = parseEnv(process.env);
