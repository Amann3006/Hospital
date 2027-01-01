import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } from '../src/config/cookie.js';
import { resetAuthRateLimits } from '../src/middleware/rateLimitAuth.js';
import { buildCookieHeader, extractCookieValue, registerSession } from './helpers/authSession.js';

const validUser = {
  name: 'Aarav Mehta',
  email: 'aarav@example.com',
  password: 'Password123',
  phone: '+91 9876543210',
  dateOfBirth: '1995-04-12',
};

describe('Authentication API (/api/auth) — HTTP-only Cookies & CSRF', () => {
  beforeEach(() => {
    resetAuthRateLimits();
  });

  it('registers a patient, sets HttpOnly JWT & CSRF cookies, and never exposes token in JSON', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeUndefined();
    expect(res.body.data.user.email).toBe('aarav@example.com');
    expect(res.body.data.user.role).toBe('patient');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.tokenVersion).toBeUndefined();

    const setCookies = res.headers['set-cookie'] as unknown as string[];
    const authHeader = setCookies.find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`)) ?? '';
    const csrfHeader = setCookies.find((c) => c.startsWith(`${CSRF_COOKIE_NAME}=`)) ?? '';
    expect(authHeader).toContain('HttpOnly');
    expect(authHeader).toContain('SameSite=Lax');
    expect(csrfHeader).toBeTruthy();
    expect(csrfHeader).not.toContain('HttpOnly');
  });

  it('rejects duplicate email registration with 409 Conflict', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('rejects missing fields, weak password, invalid email, and self-assigned role field', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'weak',
      role: 'admin',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.length).toBeGreaterThanOrEqual(4);
  });

  it('logs in with valid credentials and returns identical generic 401 for wrong password or missing email', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'AARAV@example.com',
      password: validUser.password,
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeUndefined();
    expect(extractCookieValue(okRes.headers['set-cookie'], AUTH_COOKIE_NAME)).toBeTruthy();

    const wrongPwd = await request(app).post('/api/auth/login').send({
      email: validUser.email,
      password: 'WrongPassword1',
    });
    const unknownEmail = await request(app).post('/api/auth/login').send({
      email: 'nonexistent@example.com',
      password: 'WrongPassword1',
    });
    expect(wrongPwd.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPwd.body.error.message).toBe(unknownEmail.body.error.message);
  });

  it('restores session via GET /api/auth/me and revokes cookie permanently on logout', async () => {
    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const session = await registerSession(validUser);
    const cookieHeader = buildCookieHeader(session.authCookie, session.csrfToken);

    const me = await request(app).get('/api/auth/me').set('Cookie', cookieHeader);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('aarav@example.com');

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', session.csrfToken);
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.data.loggedOut).toBe(true);

    // Replaying the old JWT cookie after logout must fail because tokenVersion incremented
    const replay = await request(app).get('/api/auth/me').set('Cookie', cookieHeader);
    expect(replay.status).toBe(401);
    expect(replay.body.error.message).toContain('revoked');
  });
});
