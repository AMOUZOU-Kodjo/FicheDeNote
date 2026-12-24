import { ChevronRight } from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { SyncBadge } from '../components/SyncBadge.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';

export function Topbar({ sidebar, pendingCount }) {
  const online = useOnlineStatus();
  return (
    <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-center gap-x-3 gap-y-2 border-b border-base-300 bg-base-100 px-4 py-2 lg:justify-start">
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
      <div className="flex w-full justify-center lg:ml-auto lg:w-auto lg:justify-end">
        <SyncBadge pendingCount={pendingCount} online={online} />
      </div>
    </header>
  );
}
