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
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function issueRefreshToken(db, teacherId) {
  const token = randomToken(48);
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + config.refreshTtlSeconds * 1000).toISOString();
  saveRefreshSession(db, { id, teacherId, tokenHash: hashToken(token), expiresAt });
  return { token, id, expiresAt };
}

export function rotateRefreshToken(db, token) {
  const session = getRefreshSessionByHash(db, hashToken(token));
  if (!session || session.revoked_at) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) return null;
  const teacher = getTeacherById(db, session.teacher_id);
  if (!teacher) return null;
  const next = issueRefreshToken(db, teacher.id);
  revokeRefreshSession(db, session.id, next.id);
  return { teacher, refreshToken: next.token, refreshExpiresAt: next.expiresAt };
}

export async function hashPassword(password) {
  const { argon2 } = await import('node:crypto');
  const { promisify } = await import('node:util');
  const fn = promisify(argon2);
  return fn('argon2id', {
    message: password,
    nonce: randomToken(16),
    parallelism: 1,
    tagLength: 32,
    memory: 19456,
    passes: 2,
  }).then((buf) => buf.toString('base64'));
}

export async function verifyPassword(password, hash) {
  // Stored as base64 derived key only for local-dev simplicity is NOT acceptable.
  // We store phc-like encoded string produced below.
  const { argon2 } = await import('node:crypto');
  const { promisify } = await import('node:util');
  const fn = promisify(argon2);
  try {
    // hash format: argon2id$v=1$m=19456,t=2,p=1$<saltB64>$<hashB64>
    const parts = String(hash).split('$');
    if (parts.length !== 5 || parts[0] !== 'argon2id') return false;
    const params = Object.fromEntries(parts[2].split(',').map((p) => p.split('=')));
    const salt = Buffer.from(parts[3], 'base64');
    const expected = Buffer.from(parts[4], 'base64');
    const actual = await fn('argon2id', {
      message: password,
      nonce: salt,
      parallelism: Number(params.p),
      tagLength: expected.length,
      memory: Number(params.m),
      passes: Number(params.t),
    });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function makePasswordHash(password) {
  const { argon2 } = await import('node:crypto');
  const { promisify } = await import('node:util');
  const fn = promisify(argon2);
  const salt = Buffer.from(randomToken(16), 'base64url');
  const derived = await fn('argon2id', {
    message: password,
    nonce: salt,
    parallelism: 1,
    tagLength: 32,
    memory: 19456,
    passes: 2,
  });
  return `argon2id$v=1$m=19456,t=2,p=1$${salt.toString('base64')}$${Buffer.from(derived).toString('base64')}`;
}

export function parseCookies(header = '') {
  return Object.fromEntries(
    header
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf('=');
        if (index < 0) return [part, ''];
        return [decodeURIComponent(part.slice(0, index)), decodeURIComponent(part.slice(index + 1))];
      }),
  );
}

export function refreshCookie(token, { maxAge = config.refreshTtlSeconds, clear = false } = {}) {
  const parts = [
    `refresh_token=${clear ? '' : encodeURIComponent(token)}`,
    'Path=/api/v1/auth',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${clear ? 0 : maxAge}`,
  ];
  if (config.cookieSecure) parts.push('Secure');
  return parts.join('; ');
}
