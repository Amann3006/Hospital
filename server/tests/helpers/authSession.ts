import request from 'supertest';
import { app } from '../../src/app.js';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } from '../../src/config/cookie.js';

export interface CookieSession {
  cookies: string[];
  authCookie: string;
  csrfToken: string;
  user: { id: string; name: string; email: string; role: string };
}

export function extractCookieValue(
  setCookies: string[] | string | undefined,
  name: string,
): string {
  const list = Array.isArray(setCookies) ? setCookies : setCookies ? [setCookies] : [];
  for (const header of list) {
    const pair = header.split(';')[0];
    if (pair.startsWith(`${name}=`)) {
      return pair.slice(name.length + 1);
    }
  }
  return '';
}

export function buildCookieHeader(authToken: string, csrfToken: string): string {
  const parts: string[] = [];
  if (authToken) parts.push(`${AUTH_COOKIE_NAME}=${authToken}`);
  if (csrfToken) parts.push(`${CSRF_COOKIE_NAME}=${csrfToken}`);
  return parts.join('; ');
}

export async function registerSession(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  dateOfBirth?: string;
}): Promise<CookieSession> {
  const res = await request(app).post('/api/auth/register').send(payload);
  const rawSetCookie = res.headers['set-cookie'];
  const list = Array.isArray(rawSetCookie) ? rawSetCookie : rawSetCookie ? [rawSetCookie] : [];
  const authCookie = extractCookieValue(list, AUTH_COOKIE_NAME);
  const csrfToken = extractCookieValue(list, CSRF_COOKIE_NAME);
  return {
    cookies: list,
    authCookie,
    csrfToken,
    user: res.body.data.user,
  };
}

export async function loginSession(email: string, password: string): Promise<CookieSession> {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  const rawSetCookie = res.headers['set-cookie'];
  const list = Array.isArray(rawSetCookie) ? rawSetCookie : rawSetCookie ? [rawSetCookie] : [];
  const authCookie = extractCookieValue(list, AUTH_COOKIE_NAME);
  const csrfToken = extractCookieValue(list, CSRF_COOKIE_NAME);
  return {
    cookies: list,
    authCookie,
    csrfToken,
    user: res.body.data.user,
  };
}
