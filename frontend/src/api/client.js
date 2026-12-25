const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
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

async function fetchOnce(path, { method, body, token }) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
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

async function request(path, options = {}) {
  try {
    return await fetchOnce(path, options);
  } catch (error) {
    // Le premier réveil d'un hébergement à froid peut couper la connexion.
    // Une seule tentative supplémentaire ; les opérations sont idempotentes (op_id).
    if (!(error instanceof TypeError)) throw error;
    await new Promise((resolve) => setTimeout(resolve, 600));
    return fetchOnce(path, options);
  }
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
