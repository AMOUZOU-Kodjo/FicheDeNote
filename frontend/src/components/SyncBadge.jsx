import { CheckCircle2, HardDrive, Hourglass } from 'lucide-react';

/** État local visible en permanence ; la synchronisation serveur arrive aux jalons M4/M5. */
export function SyncBadge({ pendingCount = 0, online = true }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-end" role="status" aria-live="polite">
      <span className="badge gap-1 border-base-300 bg-base-100 text-base-content">
        <HardDrive className="size-4 text-success" aria-hidden="true" />
        Enregistré sur l'appareil
      </span>
      {!online && (
        <span className="badge badge-warning gap-1">
          Hors ligne — la saisie continue
        </span>
      )}
      {pendingCount > 0 && (
        <span className="badge badge-warning gap-1">
          <Hourglass className="size-4" aria-hidden="true" />
          {pendingCount} changement{pendingCount > 1 ? 's' : ''} à synchroniser
        </span>
      )}
      {pendingCount === 0 && (
        <span className="badge gap-1 border-base-300 bg-base-100 text-base-content/70">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          Aucun changement en attente
        </span>
      )}
    </div>
  );
}
