import { useCallback, useEffect, useRef, useState } from 'react';
import { getRepositories } from '../db/repositories.js';
import { loadSession } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';

function humanError(error) {
  const message = error?.message || '';
  if (message === 'no_session' || error?.status === 401) {
    return 'Session expirée : reconnectez-vous dans Paramètres pour synchroniser.';
  }
  if (error instanceof TypeError || !error?.status) {
    return 'Serveur inaccessible : vos notes restent enregistrées sur l’appareil. Réessayez dans quelques instants.';
  }
  return `Synchronisation impossible (${message}). Vos notes restent sur l’appareil.`;
}

function countLabel(count, singular, multiple = `${singular}s`) {
  return `${count} ${count > 1 ? multiple : singular}`;
}

function accord(count) {
  return count > 1 ? 's' : '';
}

export function useSync({ intervalMs = 15000, onShowConflicts, onShowSettings } = {}) {
  const [state, setState] = useState({ status: 'idle', lastResult: null, error: null });
  const running = useRef(false);
  const queuedManual = useRef(false);
  const runRef = useRef(null);
  const reposRef = useRef(null);
  const showToast = useToast();
  const callbacks = useRef({ onShowConflicts, onShowSettings });
  callbacks.current = { onShowConflicts, onShowSettings };
  if (!reposRef.current) reposRef.current = getRepositories();

  const run = useCallback(async (reason = 'manual') => {
    if (running.current) {
      // Un clic pendant une synchro automatique ne doit jamais être ignoré.
      if (reason === 'manual') queuedManual.current = true;
      return;
    }
    const manual = reason === 'manual';
    const session = loadSession();
    if (!session) {
      setState({ status: 'local', lastResult: null, error: null });
      if (manual) {
        showToast('Aucun compte connecté : vos notes restent sur cet appareil.', {
          tone: 'warning',
          action: callbacks.current.onShowSettings ? { label: 'Paramètres', onClick: callbacks.current.onShowSettings } : null,
        });
      }
      return;
    }
    if (!globalThis.navigator?.onLine && reason !== 'manual') {
      setState((s) => ({ ...s, status: 'offline' }));
      return;
    }
    running.current = true;
    setState((s) => ({ ...s, status: 'syncing', error: null }));
    try {
      const result = await reposRef.current.syncNow();
      if (!result.ok) {
        setState({ status: 'local', lastResult: result, error: null });
        if (manual) {
          showToast('Aucun compte connecté : reconnectez-vous dans Paramètres pour synchroniser.', {
            tone: 'warning',
            action: callbacks.current.onShowSettings ? { label: 'Paramètres', onClick: callbacks.current.onShowSettings } : null,
          });
        }
        return;
      }
      setState({ status: 'idle', lastResult: { ...result, reason }, error: null });
      if (manual) {
        const sent = result.push?.pushed ?? 0;
        const received = result.pull?.pulled ?? 0;
        const conflicts = result.push?.conflicts ?? 0;
        const rejected = result.push?.rejected ?? 0;
        const pending = await reposRef.current.pendingOutboxCount();

        if (conflicts > 0) {
          showToast(`${countLabel(conflicts, 'conflit')} à arbitrer : rien n’a été écrasé. Choisissez la version à garder.`, {
            tone: 'warning',
            action: callbacks.current.onShowConflicts ? { label: 'Voir les conflits', onClick: callbacks.current.onShowConflicts } : null,
          });
        } else if (rejected > 0) {
          showToast(`${countLabel(rejected, 'changement')} refusé${accord(rejected)} par le serveur. Voir le détail dans Paramètres.`, {
            tone: 'error',
            action: callbacks.current.onShowSettings ? { label: 'Paramètres', onClick: callbacks.current.onShowSettings } : null,
          });
        } else if (sent > 0 || received > 0) {
          const parts = [];
          if (sent > 0) parts.push(`${countLabel(sent, 'changement')} envoyé${accord(sent)}`);
          if (received > 0) parts.push(`${countLabel(received, 'mise à jour')} reçue${accord(received)}`);
          showToast(`Synchronisation terminée : ${parts.join(', ')}.`, { tone: 'success' });
        } else if (pending > 0) {
          showToast('Des changements restent en attente : réessayez dans un instant.', { tone: 'warning' });
        } else {
          showToast('Tout est à jour : aucun changement en attente.', { tone: 'success' });
        }
      }
    } catch (error) {
      setState({ status: 'error', lastResult: null, error: error.message || 'sync_error' });
      if (manual) showToast(humanError(error), { tone: 'error' });
    } finally {
      running.current = false;
      if (queuedManual.current) {
        queuedManual.current = false;
        queueMicrotask(() => runRef.current?.('manual'));
      }
    }
  }, [showToast]);
  runRef.current = run;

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
