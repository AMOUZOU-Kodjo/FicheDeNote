import { useEffect, useState } from 'react';

/** Indicateur d'affichage uniquement : la saisie et les calculs ne dépendent jamais du réseau. */
export function useOnlineStatus() {
  const [online, setOnline] = useState(() => globalThis.navigator?.onLine ?? true);

  useEffect(() => {
    const update = () => setOnline(globalThis.navigator?.onLine ?? true);
    globalThis.addEventListener?.('online', update);
    globalThis.addEventListener?.('offline', update);
    return () => {
      globalThis.removeEventListener?.('online', update);
      globalThis.removeEventListener?.('offline', update);
    };
  }, []);

  return online;
}
