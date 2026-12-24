import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'carnet-notes:sidebar-open';

function readStored() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // Stockage indisponible : on utilise la valeur par défaut.
  }
  return null;
}

export function useSidebar() {
  const [isDesktop, setIsDesktop] = useState(
    () => globalThis.matchMedia?.('(min-width: 1024px)').matches ?? true,
  );
  const [stored, setStored] = useState(readStored);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const query = globalThis.matchMedia?.('(min-width: 1024px)');
    if (!query) return undefined;
    const onChange = (event) => setIsDesktop(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const desktopOpen = stored ?? isDesktop;

  const setDesktopOpen = useCallback((value) => {
    setStored(value);
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, String(value));
    } catch {
      // Préférence non persistée si le stockage est bloqué.
    }
  }, []);

  return {
    isDesktop,
    desktopOpen,
    mobileOpen,
    toggleDesktop: () => setDesktopOpen(!desktopOpen),
    openMobile: () => setMobileOpen(true),
    closeMobile: () => setMobileOpen(false),
    toggleMobile: () => setMobileOpen((open) => !open),
  };
}
