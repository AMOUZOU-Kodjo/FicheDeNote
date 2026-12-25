import { useCallback, useState } from 'react';
import { api, loadSession, saveSession } from '../api/client.js';
import { attachLocalDataToAccount, closeRepositories, ensureLocalProfile } from '../db/repositories.js';

export function useAuthSession() {
  const [session, setSession] = useState(loadSession);
  const [busy, setBusy] = useState(false);

  const applySession = useCallback(async (result) => {
    const teacher = result.teacher;
    const attached = await attachLocalDataToAccount(teacher);
    const next = {
      accessToken: result.access_token,
      expiresIn: result.expires_in,
      teacher,
      attached,
    };
    saveSession({ accessToken: next.accessToken, expiresIn: next.expiresIn, teacher: next.teacher });
    setSession(next);
    // Recharge pour rouvrir la base Dexie du compte sur toute l'application.
    window.location.reload();
    return next;
  }, []);

  const register = useCallback(async (payload) => {
    setBusy(true);
    try { return await applySession(await api.register(payload)); }
    finally { setBusy(false); }
  }, [applySession]);

  const login = useCallback(async (payload) => {
    setBusy(true);
    try { return await applySession(await api.login(payload)); }
    finally { setBusy(false); }
  }, [applySession]);

  const refresh = useCallback(async () => {
    setBusy(true);
    try { return await applySession(await api.refresh()); }
    finally { setBusy(false); }
  }, [applySession]);

  const logout = useCallback(async () => {
    setBusy(true);
    try {
      try { await api.logout(); } catch { /* session locale cleared below even if server unreachable */ }
      saveSession(null);
      setSession(null);
      // Les données locales restent sur l'appareil ; la session seule est effacée.
      await closeRepositories();
      ensureLocalProfile();
      window.location.reload();
    } finally { setBusy(false); }
  }, []);

  return { session, busy, register, login, refresh, logout };
}
