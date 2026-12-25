import { useCallback, useEffect, useRef, useState } from 'react';
import { getRepositories } from '../db/repositories.js';
import { loadSession } from '../api/client.js';

export function useSync({ intervalMs = 15000 } = {}) {
  const [state, setState] = useState({ status: 'idle', lastResult: null, error: null });
  const running = useRef(false);
  const reposRef = useRef(null);
  if (!reposRef.current) reposRef.current = getRepositories();

  const run = useCallback(async (reason = 'manual') => {
    if (running.current) return;
    const session = loadSession();
    if (!session) { setState({ status: 'local', lastResult: null, error: null }); return; }
    if (!globalThis.navigator?.onLine && reason !== 'manual') { setState((s) => ({ ...s, status: 'offline' })); return; }
    running.current = true;
    setState((s) => ({ ...s, status: 'syncing', error: null }));
    try {
      const result = await reposRef.current.syncNow();
      setState({ status: result.ok ? 'idle' : 'local', lastResult: { ...result, reason }, error: null });
    } catch (error) {
      setState({ status: 'error', lastResult: null, error: error.message || 'sync_error' });
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => { run('open'); }, [run]);

  useEffect(() => {
    const onOnline = () => run('online');
    const onFocus = () => run('focus');
    window.addEventListener('online', onOnline);
    window.addEventListener('focus', onFocus);
    const id = window.setInterval(() => run('interval'), intervalMs);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('focus', onFocus);
      window.clearInterval(id);
    };
  }, [run, intervalMs]);

  return { ...state, syncNow: () => run('manual') };
}
