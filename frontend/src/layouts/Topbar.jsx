import { ChevronRight, RefreshCw } from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { SyncBadge } from '../components/SyncBadge.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';

export function Topbar({ sidebar, pendingCount, conflictCount = 0, syncing = false, onSync }) {
  const online = useOnlineStatus();
  return (
    <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center gap-3 border-b border-base-300 bg-base-100 px-4 py-2">
      {!sidebar.isDesktop && (
        <Button
          variant="ghost"
          size="sm"
          className="min-w-11 lg:hidden"
          aria-label="Ouvrir le menu"
          aria-expanded={sidebar.mobileOpen}
          onClick={sidebar.toggleMobile}
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </Button>
      )}
      <span className="font-semibold text-base-content lg:hidden">Carnet de notes</span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <SyncBadge pendingCount={pendingCount} conflictCount={conflictCount} online={online} syncing={syncing} />
        <Button variant="ghost" size="sm" className="min-h-11" onClick={onSync} disabled={syncing} aria-label="Synchroniser maintenant">
          <RefreshCw className={`size-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span className="hidden sm:inline">Synchroniser</span>
        </Button>
      </div>
    </header>
  );
}
