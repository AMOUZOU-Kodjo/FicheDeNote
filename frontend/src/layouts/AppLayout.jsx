import { useCallback, useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CookieConsentBanner } from '../components/CookieConsentBanner.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useSidebar } from '../hooks/useSidebar.js';
import { getRepositories } from '../db/repositories.js';
import { UpdateBanner } from '../pwa/UpdateBanner.jsx';
import { useSync } from '../hooks/useSync.js';
import { Footer } from './Footer.jsx';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

export function AppLayout() {
  const sidebar = useSidebar();
  const navigate = useNavigate();
  const location = useLocation();
  usePageMeta(location.pathname);
  const repos = getRepositories();
  const pendingCount = useLiveQuery(() => repos.pendingOutboxCount(), [repos], 0);
  const conflictCount = useLiveQuery(() => repos.conflictCount(), [repos], 0);
  const rejectedCount = useLiveQuery(() => repos.rejectedOutboxCount(), [repos], 0);
  const onShowConflicts = useCallback(() => navigate('/settings#conflicts'), [navigate]);
  const onShowSettings = useCallback(() => navigate('/settings'), [navigate]);
  const sync = useSync({ onShowConflicts, onShowSettings });
  const syncRef = useRef(sync.syncNow);
  syncRef.current = sync.syncNow;

  // Déclenche une synchro après saisie (délai) quand des changements apparaissent.
  useEffect(() => {
    if ((pendingCount ?? 0) <= 0) return;
    const id = window.setTimeout(() => { syncRef.current('auto'); }, 4000);
    return () => window.clearTimeout(id);
  }, [pendingCount]);

  return (
    <div className="flex min-h-screen bg-base-200 text-base-content">
      <Sidebar sidebar={sidebar} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          sidebar={sidebar}
          pendingCount={pendingCount ?? 0}
          conflictCount={conflictCount ?? 0}
          rejectedCount={rejectedCount ?? 0}
          syncing={sync.status === 'syncing'}
          syncError={sync.error}
          onSync={sync.syncNow}
          onShowConflicts={onShowConflicts}
          onShowSettings={onShowSettings}
        />
        <UpdateBanner />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
        <Footer />
      </div>
      <CookieConsentBanner />
    </div>
  );
}
