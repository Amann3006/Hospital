import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';

const validUser = {
  name: 'Aarav Mehta',
  email: 'aarav@example.com',
  password: 'Password123',
  phone: '+91 9876543210',
  dateOfBirth: '1995-04-12',
};

describe('Authentication API (/api/auth)', () => {
  it('registers a new patient, hashes password, and returns a JWT', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('aarav@example.com');
    expect(res.body.data.user.role).toBe('patient');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('rejects duplicate email registration with 409 Conflict', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: 'CONFLICT' },
    });
  });

  it('rejects missing fields, weak password, invalid email, and unexpected role field', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'weak',
      role: 'admin',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
    expect(res.body.error.details.length).toBeGreaterThanOrEqual(4);
  });

  it('logs in with valid credentials and rejects wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'AARAV@example.com',
      password: validUser.password,
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeTruthy();

    const badRes = await request(app).post('/api/auth/login').send({
      email: validUser.email,
      password: 'WrongPassword1',
    });
    expect(badRes.status).toBe(401);
    expect(badRes.body.error.code).toBe('UNAUTHORIZED');
  });

  it('protects GET /api/auth/me against missing or tampered JWTs', async () => {
    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const invalid = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalid.status).toBe(401);
    expect(invalid.body.error.code).toBe('INVALID_TOKEN');

    const reg = await request(app).post('/api/auth/register').send(validUser);
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('aarav@example.com');
  });
});
