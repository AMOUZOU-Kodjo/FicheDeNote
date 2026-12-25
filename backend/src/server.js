import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { config } from './config.js';
import { openStore, createTeacher, getTeacherByEmail, getTeacherById, getRefreshSessionByHash, revokeRefreshSession, revokeAllRefreshSessions, now } from './store.js';
import { issueAccessToken, issueRefreshToken, rotateRefreshToken, makePasswordHash, verifyPassword, parseCookies, refreshCookie, verifyAccessToken, hashToken } from './auth.js';
import { handlePush, handlePull } from './sync.js';

function corsHeaders(origin) {
  const allowed = String(config.corsOrigin).split(',').map((v) => v.trim()).filter(Boolean);
  const allow = origin && allowed.includes(origin) ? origin : (allowed[0] ?? 'http://localhost:5173');
  return {
    'access-control-allow-origin': allow,
    'access-control-allow-credentials': 'true',
    'access-control-allow-headers': 'content-type, authorization',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'vary': 'Origin',
  };
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1_000_000) throw Object.assign(new Error('payload_too_large'), { status: 413 });
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('invalid_json'), { status: 400 }); }
}

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}
function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function assertPassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    throw Object.assign(new Error('password_too_short'), { status: 400 });
  }
}
function teacherPayload(teacher) {
  return { id: teacher.id, email: teacher.email, name: teacher.name ?? '' };
}

export function createServer(options = {}) {
  const db = options.db ?? openStore(config.dbPath);
  const loginHits = new Map();

  function send(req, res, status, body, headers = {}) {
    const data = body === undefined ? '' : JSON.stringify(body);
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': Buffer.byteLength(data),
      ...corsHeaders(req.headers.origin),
      ...headers,
    });
    res.end(data);
  }

  function requireAuth(req) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    const payload = token ? verifyAccessToken(token) : null;
    if (!payload) throw Object.assign(new Error('unauthorized'), { status: 401 });
    const teacher = getTeacherById(db, payload.sub);
    if (!teacher) throw Object.assign(new Error('unauthorized'), { status: 401 });
    return teacher;
  }

  function rateLimit(key) {
    const nowMs = Date.now();
    const fresh = (loginHits.get(key) ?? []).filter((t) => nowMs - t < config.loginWindowMs);
    fresh.push(nowMs);
    loginHits.set(key, fresh);
    if (fresh.length > config.loginMaxAttempts) throw Object.assign(new Error('too_many_attempts'), { status: 429 });
  }

  async function handleAuthRegister(req, res) {
    const body = await readJson(req);
    const email = normalizeEmail(body.email);
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const password = body.password;
    if (!isEmail(email)) return send(req, res, 400, { error: 'invalid_email' });
    assertPassword(password);
    if (getTeacherByEmail(db, email)) return send(req, res, 409, { error: 'email_already_used' });
    const teacher = createTeacher(db, { email, name, passwordHash: await makePasswordHash(password) });
    const refresh = issueRefreshToken(db, teacher.id);
    const accessToken = issueAccessToken(teacher);
    send(req, res, 201, { teacher: teacherPayload(teacher), access_token: accessToken, expires_in: config.accessTtlSeconds }, {
      'set-cookie': refreshCookie(refresh.token),
    });
  }

  async function handleAuthLogin(req, res) {
    const body = await readJson(req);
    const email = normalizeEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';
    rateLimit(`${req.socket.remoteAddress ?? 'ip'}:${email || 'none'}`);
    if (!isEmail(email)) return send(req, res, 400, { error: 'invalid_credentials' });
    const teacher = getTeacherByEmail(db, email);
    const ok = teacher ? await verifyPassword(password, teacher.password_hash) : false;
    if (!teacher || !ok) return send(req, res, 401, { error: 'invalid_credentials' });
    const refresh = issueRefreshToken(db, teacher.id);
    send(req, res, 200, { teacher: teacherPayload(teacher), access_token: issueAccessToken(teacher), expires_in: config.accessTtlSeconds }, {
      'set-cookie': refreshCookie(refresh.token),
    });
  }

  async function handleAuthRefresh(req, res) {
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies.refresh_token;
    if (!token) return send(req, res, 401, { error: 'missing_refresh_token' });
    const rotated = rotateRefreshToken(db, token);
    if (!rotated) return send(req, res, 401, { error: 'invalid_refresh_token' }, { 'set-cookie': refreshCookie('', { clear: true }) });
    send(req, res, 200, { teacher: teacherPayload(rotated.teacher), access_token: issueAccessToken(rotated.teacher), expires_in: config.accessTtlSeconds }, {
      'set-cookie': refreshCookie(rotated.refreshToken),
    });
  }

  async function handleAuthLogout(req, res) {
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies.refresh_token;
    if (token) {
      const session = getRefreshSessionByHash(db, hashToken(token));
      if (session) revokeRefreshSession(db, session.id);
    }
    send(req, res, 200, { ok: true }, { 'set-cookie': refreshCookie('', { clear: true }) });
  }

  async function handleForgotPassword(req, res) {
    const body = await readJson(req);
    const email = normalizeEmail(body.email);
    let resetToken;
    if (isEmail(email)) {
      const teacher = getTeacherByEmail(db, email);
      if (teacher) {
        resetToken = randomUUID();
        db.prepare(`CREATE TABLE IF NOT EXISTS password_resets (token_hash TEXT PRIMARY KEY, teacher_id TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT, created_at TEXT NOT NULL)`).run();
        db.prepare(`INSERT INTO password_resets (token_hash, teacher_id, expires_at, created_at) VALUES (?, ?, ?, ?)`)
          .run(hashToken(resetToken), teacher.id, new Date(Date.now() + 30 * 60 * 1000).toISOString(), now());
        // No email delivery in M4; token intentionally not logged.
      }
    }
    const payload = { ok: true };
    if (process.env.NODE_ENV === 'test' && resetToken) payload.reset_token = resetToken;
    send(req, res, 200, payload);
  }

  async function handleResetPassword(req, res) {
    const body = await readJson(req);
    const token = typeof body.token === 'string' ? body.token : '';
    const password = body.password;
    assertPassword(password);
    db.prepare(`CREATE TABLE IF NOT EXISTS password_resets (token_hash TEXT PRIMARY KEY, teacher_id TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT, created_at TEXT NOT NULL)`).run();
    const row = db.prepare('SELECT * FROM password_resets WHERE token_hash = ?').get(hashToken(token));
    if (!row || row.used_at || new Date(row.expires_at).getTime() <= Date.now()) {
      return send(req, res, 400, { error: 'invalid_or_expired_token' });
    }
    const passwordHash = await makePasswordHash(password);
    db.prepare('UPDATE teachers SET password_hash = ?, updated_at = ? WHERE id = ?').run(passwordHash, now(), row.teacher_id);
    db.prepare('UPDATE password_resets SET used_at = ? WHERE token_hash = ?').run(now(), hashToken(token));
    revokeAllRefreshSessions(db, row.teacher_id);
    send(req, res, 200, { ok: true });
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    try {
      if (req.method === 'OPTIONS') { res.writeHead(204, corsHeaders(req.headers.origin)); return res.end(); }
      if (req.method === 'GET' && url.pathname === '/api/health') return send(req, res, 200, { ok: true });
      if (req.method === 'POST' && url.pathname === '/api/v1/auth/register') return await handleAuthRegister(req, res);
      if (req.method === 'POST' && url.pathname === '/api/v1/auth/login') return await handleAuthLogin(req, res);
      if (req.method === 'POST' && url.pathname === '/api/v1/auth/refresh') return await handleAuthRefresh(req, res);
      if (req.method === 'POST' && url.pathname === '/api/v1/auth/logout') return await handleAuthLogout(req, res);
      if (req.method === 'POST' && url.pathname === '/api/v1/auth/forgot-password') return await handleForgotPassword(req, res);
      if (req.method === 'POST' && url.pathname === '/api/v1/auth/reset-password') return await handleResetPassword(req, res);
      if (url.pathname === '/api/v1/sync/push' && req.method === 'POST') {
        const teacher = requireAuth(req);
        return send(req, res, 200, handlePush(db, teacher, await readJson(req)));
      }
      if (url.pathname === '/api/v1/sync/pull' && req.method === 'GET') {
        const teacher = requireAuth(req);
        const cursor = Number(url.searchParams.get('cursor') ?? '0');
        const limit = Math.min(Number(url.searchParams.get('limit') ?? '100') || 100, 500);
        return send(req, res, 200, handlePull(db, teacher, { cursor, limit }));
      }
      return send(req, res, 404, { error: 'not_found' });
    } catch (error) {
      const status = error.status ?? 500;
      const message = status >= 500 ? 'internal_error' : (error.message || 'error');
      if (status >= 500) console.error('server_error');
      return send(req, res, status, { error: message });
    }
  });

  return { server, db };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const { server } = createServer();
  server.listen(config.port, config.host, () => {
    console.log(`API listening on http://${config.host}:${config.port}`);
  });
  server.on('error', (error) => {
    console.error('server_start_error', error.message);
    process.exit(1);
  });
}
