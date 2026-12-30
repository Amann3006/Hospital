import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { requestTimer } from '../src/middleware/requestTimer.js';

describe('Health, timing, CORS, env validation & global error handling', () => {
  it('GET /api/health returns 200 with status, database state, and timing headers', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('mediorbit-server');
    expect(res.body.data.database).toBe('connected');
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(Number(res.headers['x-response-time-ms'])).toBeGreaterThanOrEqual(0);
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('returns consistent 404 JSON envelope for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      error: {
        code: 'NOT_FOUND',
      },
    });
    expect(res.body.error.message).toContain('/api/does-not-exist');
    expect(res.body.error.stack).toBeUndefined();
  });

  it('returns 400 MALFORMED_JSON for invalid JSON payloads', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "broken"');

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      error: {
        code: 'MALFORMED_JSON',
      },
    });
  });

  it('rejects disallowed CORS origins with 403', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example.com');

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: {
        code: 'CORS_FORBIDDEN',
      },
    });
  });

  it('handles unexpected errors safely without leaking stack traces', async () => {
    const testApp = express();
    testApp.use(requestTimer);
    testApp.get('/boom', () => {
      throw new Error('Sensitive DB credential leak test');
    });
    testApp.use(errorHandler);

    const res = await request(testApp).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toMatchObject({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
    expect(res.body.error.stack).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('Sensitive DB credential');
  });

  it('validates environment variables and rejects weak secrets or wildcard prod CORS', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        PORT: '5000',
        MONGODB_URI: 'invalid-uri',
        JWT_SECRET: 'short',
        CORS_ORIGIN: '*',
      }),
    ).toThrow(/Invalid environment configuration/);
  });
});
