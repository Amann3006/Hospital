import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import type { ErrorEnvelope } from '../utils/response.js';

interface MongoDuplicateError extends Error {
  code?: number;
  keyValue?: Record<string, unknown>;
}

interface BodyParserSyntaxError extends SyntaxError {
  status?: number;
  type?: string;
}

function isBodyParserError(err: unknown): err is BodyParserSyntaxError {
  return (
    err instanceof SyntaxError &&
    typeof (err as BodyParserSyntaxError).status === 'number' &&
    (err as BodyParserSyntaxError).status === 400
  );
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): Response<ErrorEnvelope> {
  let statusCode = 500;
  let code = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected error occurred';
  let details: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Request validation failed';
    details = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'root',
      message: issue.message,
    }));
  } else if (isBodyParserError(err)) {
    statusCode = 400;
    code = 'MALFORMED_JSON';
    message = 'Malformed JSON request body';
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid ${err.path}: ${String(err.value)}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    code = 'DATABASE_VALIDATION_ERROR';
    message = 'Database validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (
    typeof err === 'object' &&
    err !== null &&
    (err as MongoDuplicateError).code === 11000
  ) {
    const dupErr = err as MongoDuplicateError;
    const fields = Object.keys(dupErr.keyValue ?? {});
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    message =
      fields.length > 0
        ? `A record with that ${fields.join(', ')} already exists`
        : 'Duplicate resource conflict';
  } else if (err instanceof jwt.TokenExpiredError) {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired';
  } else if (err instanceof jwt.JsonWebTokenError) {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid authentication token';
  } else if (err instanceof Error && err.message.startsWith('CORS policy:')) {
    statusCode = 403;
    code = 'CORS_FORBIDDEN';
    message = 'Origin not allowed by CORS policy';
  }

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    const logMessage = err instanceof Error ? (err.stack ?? err.message) : String(err);
    console.error(
      `[mediorbit-error] [${req.requestId ?? 'n/a'}] ${req.method} ${req.originalUrl}\n${logMessage}`,
    );
  }

  const payload: ErrorEnvelope = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
      ...(req.requestId ? { requestId: req.requestId } : {}),
      ...(env.NODE_ENV !== 'production' &&
      env.NODE_ENV !== 'test' &&
      statusCode >= 500 &&
      err instanceof Error
        ? { stack: err.stack }
        : {}),
    },
  };

  return res.status(statusCode).json(payload);
}
