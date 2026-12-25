import { isLocalOrPrivateHost } from '../config/https.js';

const CONFIGURED_API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

// En production, une URL d'API configurée en HTTP sur un domaine public est élevée en HTTPS.
function resolveApiBase(value) {
  if (import.meta.env.PROD && value.startsWith('http://')) {
    try {
      const url = new URL(value);
      if (!isLocalOrPrivateHost(url.hostname)) {
        return `https://${url.host}${url.pathname.replace(/\/$/, '')}`;
      }
    } catch {
      return value;
    }
  }
  return value;
}

const API_BASE = resolveApiBase(CONFIGURED_API_BASE);
const SESSION_KEY = 'carnet-notes:session';

export function loadSession() {
  const raw = globalThis.localStorage?.getItem(SESSION_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export function saveSession(session) {
  if (session) globalThis.localStorage?.setItem(SESSION_KEY, JSON.stringify(session));
  else globalThis.localStorage?.removeItem(SESSION_KEY);
}

async function parseResponse(res) {
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const error = new Error(json?.error || `http_${res.status}`);
    error.status = res.status;
    error.payload = json;
    throw error;
  }
  return json;
}

const RETRY_DELAYS_MS = [800, 2500, 6000];

async function request(path, { method = 'GET', body, token } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    let res;
    try {
      res = await fetch(`${API_BASE}${path}`, {
        method,
        credentials: 'include',
        headers: {
          ...(body ? { 'content-type': 'application/json' } : {}),
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (error) {
      lastError = error;
      // Le réveil d'un hébergement à froid (Render) peut couper les premières
      // connexions pendant plusieurs secondes ; les opérations sont idempotentes (op_id).
      if (!(error instanceof TypeError) || attempt === RETRY_DELAYS_MS.length) break;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
      continue;
    }
    return parseResponse(res);
  }
  throw lastError;
}

export const api = {
  register: (data) => request('/api/v1/auth/register', { method: 'POST', body: data }),
  login: (data) => request('/api/v1/auth/login', { method: 'POST', body: data }),
  refresh: () => request('/api/v1/auth/refresh', { method: 'POST' }),
  logout: () => request('/api/v1/auth/logout', { method: 'POST' }),
  forgotPassword: (data) => request('/api/v1/auth/forgot-password', { method: 'POST', body: data }),
  resetPassword: (data) => request('/api/v1/auth/reset-password', { method: 'POST', body: data }),
  push: (token, body) => request('/api/v1/sync/push', { method: 'POST', token, body }),
  pull: (token, cursor = 0) => request(`/api/v1/sync/pull?cursor=${encodeURIComponent(cursor)}`, { token }),
};
