import { useEffect, useRef } from 'react';
import { Outlet } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSidebar } from '../hooks/useSidebar.js';
import { getRepositories } from '../db/repositories.js';
import { UpdateBanner } from '../pwa/UpdateBanner.jsx';
import { useSync } from '../hooks/useSync.js';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

export function AppLayout() {
  const sidebar = useSidebar();
  const repos = getRepositories();
  const pendingCount = useLiveQuery(() => repos.pendingOutboxCount(), [repos], 0);
  const conflictCount = useLiveQuery(() => repos.conflictCount(), [repos], 0);
  const sync = useSync();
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
        <Topbar sidebar={sidebar} pendingCount={pendingCount ?? 0} conflictCount={conflictCount ?? 0} syncing={sync.status === 'syncing'} onSync={sync.syncNow} />
        <UpdateBanner />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
