import { ChevronRight, RefreshCw } from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { SyncBadge } from '../components/SyncBadge.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';

export function Topbar({
  sidebar,
  pendingCount,
  conflictCount = 0,
  rejectedCount = 0,
  syncing = false,
  syncError = null,
  onSync,
  onShowConflicts,
  onShowSettings,
}) {
  const online = useOnlineStatus();
  return (
    <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center gap-3 border-b border-base-300 bg-base-100/95 px-4 py-2 backdrop-blur">
      {!sidebar.isDesktop && (
        <Button
          variant="ghost"
          size="sm"
          className="min-w-11"
          aria-label="Ouvrir le menu"
          aria-expanded={sidebar.mobileOpen}
          onClick={sidebar.toggleMobile}
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </Button>
      )}
      <span className="flex items-center gap-2 font-bold text-base-content lg:hidden">
        <img
          src="/icons/icon.svg"
          alt="Logo du Carnet de notes"
          width="32"
          height="32"
          className="size-8 shrink-0 rounded-field"
        />
        Carnet de notes
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <SyncBadge
          pendingCount={pendingCount}
          conflictCount={conflictCount}
          rejectedCount={rejectedCount}
          online={online}
          syncing={syncing}
          error={syncError}
          onShowConflicts={onShowConflicts}
          onShowSettings={onShowSettings}
        />
        <Button
          variant="outline"
          size="sm"
          className="min-w-11 border-primary/40 text-primary hover:bg-primary/10"
          onClick={onSync}
          disabled={syncing}
          aria-label="Synchroniser maintenant"
        >
          <RefreshCw className={`size-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span className="hidden sm:inline">Synchroniser</span>
        </Button>
      </div>
    </header>
  );
}
