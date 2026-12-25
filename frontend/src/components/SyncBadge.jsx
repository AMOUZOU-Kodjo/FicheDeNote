import { AlertTriangle, CheckCircle2, HardDrive, Hourglass, RefreshCw } from 'lucide-react';

/** État local visible en permanence ; la synchro peut échouer sans bloquer la saisie. */
export function SyncBadge({ pendingCount = 0, conflictCount = 0, online = true, syncing = false }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2" role="status" aria-live="polite">
      <span className="badge gap-1 border-base-300 bg-base-100 text-base-content">
        <HardDrive className="size-4 text-success" aria-hidden="true" />
        Enregistré sur l'appareil
      </span>
      {!online && <span className="badge badge-warning gap-1">Hors ligne — la saisie continue</span>}
      {syncing && (
        <span className="badge gap-1 border-base-300 bg-base-100 text-base-content">
          <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
          Synchronisation…
        </span>
      )}
      {pendingCount > 0 && (
        <span className="badge badge-warning gap-1">
          <Hourglass className="size-4" aria-hidden="true" />
          {pendingCount} changement{pendingCount > 1 ? 's' : ''} à synchroniser
        </span>
      )}
      {conflictCount > 0 && (
        <span className="badge badge-error gap-1">
          <AlertTriangle className="size-4" aria-hidden="true" />
          {conflictCount} conflit{conflictCount > 1 ? 's' : ''}
        </span>
      )}
      {pendingCount === 0 && conflictCount === 0 && !syncing && online && (
        <span className="badge gap-1 border-base-300 bg-base-100 text-base-content/70">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          Aucun changement en attente
        </span>
      )}
    </div>
  );
}
