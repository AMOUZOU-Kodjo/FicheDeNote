import { AlertTriangle, CheckCircle2, CloudOff, HardDrive, Hourglass, RefreshCw } from 'lucide-react';
import { Button } from './Button.jsx';

/** État local visible en permanence ; la synchro peut échouer sans bloquer la saisie. */
export function SyncBadge({
  pendingCount = 0,
  conflictCount = 0,
  rejectedCount = 0,
  online = true,
  syncing = false,
  error = null,
  onShowConflicts,
  onShowSettings,
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5" role="status" aria-live="polite">
      <span className="badge badge-sm gap-1 border-base-300 bg-base-100 font-medium text-base-content">
        <HardDrive className="size-3.5 text-success" aria-hidden="true" />
        <span className="hidden sm:inline">Enregistré sur l'appareil</span>
        <span className="sm:hidden">Local</span>
      </span>
      {!online && (
        <span className="badge badge-sm badge-warning gap-1">
          <CloudOff className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Hors ligne</span>
        </span>
      )}
      {syncing && (
        <span className="badge badge-sm gap-1 border-base-300 bg-base-100 text-base-content">
          <RefreshCw className="size-3.5 animate-spin text-primary" aria-hidden="true" />
          <span className="hidden sm:inline">Synchronisation…</span>
        </span>
      )}
      {error && (
        <span className="badge badge-sm badge-error gap-1" title={error}>
          <AlertTriangle className="size-3.5" aria-hidden="true" />
          Erreur de synchro
        </span>
      )}
      {pendingCount > 0 && (
        <span className="badge badge-sm badge-warning gap-1">
          <Hourglass className="size-3.5" aria-hidden="true" />
          {pendingCount} à envoyer
        </span>
      )}
      {conflictCount > 0 && (
        <Button
          size="xs"
          variant="outline"
          className="border-error/40 text-error"
          onClick={onShowConflicts}
          title="Choisir la version à garder"
        >
          <AlertTriangle className="size-3.5" aria-hidden="true" />
          {conflictCount} conflit{conflictCount > 1 ? 's' : ''} · Résoudre
        </Button>
      )}
      {rejectedCount > 0 && (
        <Button size="xs" variant="ghost" className="text-warning" onClick={onShowSettings}>
          {rejectedCount} refusé{rejectedCount > 1 ? 's' : ''}
        </Button>
      )}
      {!syncing && !error && online && pendingCount === 0 && conflictCount === 0 && rejectedCount === 0 && (
        <span className="badge badge-sm gap-1 border-base-300 bg-base-100 text-base-content/60">
          <CheckCircle2 className="size-3.5 text-success" aria-hidden="true" />
          <span className="hidden sm:inline">Aucun changement en attente</span>
        </span>
      )}
    </div>
  );
}
