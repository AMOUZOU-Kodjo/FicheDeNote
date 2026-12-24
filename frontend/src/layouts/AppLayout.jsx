import { Outlet } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSidebar } from '../hooks/useSidebar.js';
import { getRepositories } from '../db/repositories.js';
import { UpdateBanner } from '../pwa/UpdateBanner.jsx';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

export function AppLayout() {
  const sidebar = useSidebar();
  const repos = getRepositories();
  const pendingCount = useLiveQuery(() => repos.pendingOutboxCount(), [repos], 0);

  return (
    <div className="flex min-h-screen bg-base-200 text-base-content">
      <Sidebar sidebar={sidebar} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar sidebar={sidebar} pendingCount={pendingCount ?? 0} />
        <UpdateBanner />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
