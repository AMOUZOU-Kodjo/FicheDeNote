import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DEFAULT_DEV_SECRET = 'dev-only-secret-change-me';

export const config = {
  port: Number(process.env.PORT ?? 3001),
  host: process.env.HOST ?? '0.0.0.0',
  // PostgreSQL (Neon/Render/etc). When set, SQLite is ignored.
  databaseUrl: process.env.DATABASE_URL ?? '',
  // Local SQLite fallback (dev/tests/offline self-host).
  dbPath: process.env.DB_PATH ?? fileURLToPath(new URL('../data/app.db', import.meta.url)),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173',
  accessTtlSeconds: Number(process.env.ACCESS_TTL_SECONDS ?? 15 * 60),
  refreshTtlSeconds: Number(process.env.REFRESH_TTL_SECONDS ?? 30 * 24 * 60 * 60),
  loginWindowMs: Number(process.env.LOGIN_WINDOW_MS ?? 15 * 60 * 1000),
  loginMaxAttempts: Number(process.env.LOGIN_MAX_ATTEMPTS ?? 10),
  // Secret must come from env in real deployments; default is only for local dev/tests.
  secret: process.env.APP_SECRET ?? DEFAULT_DEV_SECRET,
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  // Lax for same-site deployments; None for cross-site (Cloudflare Pages + Render API). None requires Secure.
  cookieSameSite: process.env.COOKIE_SAMESITE ?? 'Lax',
};

export function isDevSecret() {
  return config.secret === DEFAULT_DEV_SECRET;
}

export function randomToken(bytes = 32) {
  return randomBytes(bytes).toString('base64url');
}
