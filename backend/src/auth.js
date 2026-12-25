import { randomUUID, createHash, timingSafeEqual } from 'node:crypto';
import { config, randomToken } from './config.js';
import { getRefreshSessionByHash, getTeacherById, revokeRefreshSession, saveRefreshSession } from './store.js';

const ACCESS_PREFIX = 'v1';

function b64url(input) {
  return Buffer.from(input).toString('base64url');
}
function fromB64url(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function sign(payload, secret) {
  return createHash('sha256').update(`${payload}.${secret}`).digest('base64url');
}

export function issueAccessToken(teacher) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({
    sub: teacher.id,
    email: teacher.email,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + config.accessTtlSeconds,
    v: ACCESS_PREFIX,
  }));
  const sig = sign(`${header}.${body}`, config.secret);
  return `${header}.${body}.${sig}`;
}

export function verifyAccessToken(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = sign(`${header}.${body}`, config.secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(fromB64url(body));
    if (payload.v !== ACCESS_PREFIX) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    if (typeof payload.sub !== 'string') return null;
    return payload;
  } catch {
    return null;
  }
}

export function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

export async function issueRefreshToken(db, teacherId) {
  const token = randomToken(48);
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + config.refreshTtlSeconds * 1000).toISOString();
  await saveRefreshSession(db, { id, teacherId, tokenHash: hashToken(token), expiresAt });
  return { id, token, expiresAt };
}

export async function rotateRefreshToken(db, token) {
  const session = await getRefreshSessionByHash(db, hashToken(token));
  if (!session) return null;
  if (session.revoked_at) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) return null;
  const teacher = await getTeacherById(db, session.teacher_id);
  if (!teacher) return null;
  const next = await issueRefreshToken(db, session.teacher_id);
  await revokeRefreshSession(db, session.id, next.id);
  return { teacher, refreshToken: next.token };
}

export function refreshCookie(token, options = {}) {
  const sameSite = ['Lax', 'Strict', 'None'].includes(config.cookieSameSite) ? config.cookieSameSite : 'Lax';
  const secure = config.cookieSecure || sameSite === 'None';
  const parts = [
    `refresh_token=${token ?? ''}`,
    'Path=/api/v1/auth',
    'HttpOnly',
    `SameSite=${sameSite}`,
    `Max-Age=${options.clear ? 0 : config.refreshTtlSeconds}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function parseCookies(header = '') {
  const out = {};
  for (const part of String(header).split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (!name) continue;
    out[name] = rest.join('=');
  }
  return out;
}

export async function makePasswordHash(password) {
  const salt = randomToken(16);
  const N = 16384, r = 8, p = 1, keylen = 64;
  const { scryptSync } = await import('node:crypto');
  const derived = scryptSync(String(password), salt, keylen, { N, r, p }).toString('base64url');
  return `scrypt$${N}$${r}$${p}$${salt}$${derived}`;
}

export async function verifyPassword(password, stored) {
  try {
    const [algo, n, r, p, salt, expected] = String(stored).split('$');
    if (algo !== 'scrypt' || !salt || !expected) return false;
    const { scryptSync, timingSafeEqual: tse } = await import('node:crypto');
    const exp = Buffer.from(expected, 'base64url');
    const derived = scryptSync(String(password), salt, exp.length, { N: Number(n), r: Number(r), p: Number(p) });
    if (derived.length !== exp.length) return false;
    return tse(derived, exp);
  } catch {
    return false;
  }
}
