import { useEffect, useState } from 'react';

/** Demande la persistance du stockage pour éviter l'éviction des notes hors ligne (§7). */
export function requestPersistentStorage() {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return Promise.resolve(false);
  }
  return navigator.storage.persist().catch(() => false);
}

/**
 * Enregistre le service worker en production et propose les mises à jour
 * sans jamais recharger la page à l'insu de l'enseignant.
 */
export function usePwa() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [apply, setApply] = useState(null);

  useEffect(() => {
    requestPersistentStorage();
    if (!import.meta.env.PROD) return undefined;
    let active = true;
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (!active) return;
        const update = registerSW({
          immediate: true,
          onNeedRefresh: () => setNeedRefresh(true),
          onOfflineReady: () => setOfflineReady(true),
        });
        setApply(() => update);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return {
    needRefresh,
    offlineReady,
    applyUpdate: () => apply?.(true),
    dismissUpdate: () => setNeedRefresh(false),
  };
}
