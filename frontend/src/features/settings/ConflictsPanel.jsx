import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { getRepositories } from '../../db/repositories.js';
import { GRADE_STATUS_LABELS } from '../../config/labels.js';
import { useToast } from '../../context/ToastContext.jsx';

const ENTITY_LABELS = {
  school_year: 'Année scolaire', period: 'Période', class_group: 'Classe', subject: 'Matière',
  course: 'Cours', student: 'Élève', assessment: 'Évaluation', grade: 'Note', template: 'Modèle',
};

function displayValue(data, entity) {
  if (!data) return 'Supprimé sur le serveur';
  if (entity === 'grade') {
    if (data.status && data.status !== 'present') return GRADE_STATUS_LABELS[data.status] ?? data.status;
    return data.value == null ? 'Vide' : String(data.value);
  }
  return data.name ?? data.label ?? data.last_name ?? data.title ?? data.id ?? '—';
}

export function ConflictsPanel({ primary = false }) {
  const repos = getRepositories();
  const showToast = useToast();
  const conflicts = useLiveQuery(() => repos.listConflicts(), [repos], []);
  const students = useLiveQuery(() => repos.student.list(), [repos], []);

  async function syncAfterResolve(message) {
    showToast(message, {
      action: {
        label: 'Synchroniser maintenant',
        onClick: async () => {
          try {
            const result = await repos.syncNow();
            if (result.push?.conflicts > 0) {
              showToast('Certains changements entrent encore en conflit : vérifiez les deux versions.', { tone: 'warning' });
            } else {
              showToast('Synchronisation terminée.');
            }
          } catch {
            showToast('Serveur inaccessible : réessayez dans quelques instants. Vos notes restent sur l’appareil.', { tone: 'error' });
          }
        },
      },
    });
  }

  async function resolve(id, choice) {
    await repos.resolveConflict(id, choice);
    if (choice === 'local') await syncAfterResolve('Version locale conservée. Elle est prête à être renvoyée.');
    else if (choice === 'server') showToast('Version serveur appliquée sur cet appareil.');
  }

  async function resolveAll(choice) {
    const count = await repos.resolveAllConflicts(choice);
    if (count === 0) return;
    if (choice === 'local') await syncAfterResolve(`${count} version(s) locale(s) conservée(s) et prête(s) à être renvoyée(s).`);
    else showToast(`${count} version(s) serveur appliquée(s) sur cet appareil.`);
  }

  return (
    <Card
      id="conflicts"
      title="Conflits de synchronisation"
      description="Rien n’est jamais écrasé automatiquement : choisissez la version à garder pour chaque élément."
    >
      {(conflicts ?? []).length === 0 ? (
        <div className="flex items-center gap-2 rounded-box border border-base-300 bg-base-200/40 p-3 text-sm text-base-content/70">
          <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
          Aucun conflit à arbitrer.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-box border border-warning/40 bg-warning/10 p-3">
            <div className="flex items-center gap-2 text-sm font-medium text-base-content">
              <AlertTriangle className="size-4 text-warning" aria-hidden="true" />
              {conflicts.length} conflit{conflicts.length > 1 ? 's' : ''} à résoudre
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={primary ? 'primary' : 'outline'} onClick={() => resolveAll('local')}>Tout garder (ma version)</Button>
              <Button size="sm" variant="outline" onClick={() => resolveAll('server')}>Tout garder (version serveur)</Button>
            </div>
          </div>
          {conflicts.map((conflict) => {
            const student = conflict.entity === 'grade'
              ? students?.find((s) => s.id === (conflict.local_data?.student_id ?? conflict.server_data?.student_id))
              : null;
            const subject = student ? ` · ${student.last_name} ${student.first_names}`.trim() : '';
            return (
              <div key={conflict.id} className="rounded-box border border-base-300 bg-base-100 p-4">
                <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-base-content">
                  <ArrowLeftRight className="size-4 text-primary" aria-hidden="true" />
                  {ENTITY_LABELS[conflict.entity] ?? conflict.entity}{subject}
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-field border border-base-300 bg-base-200/40 p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-base-content/70">Ma version (appareil)</p>
                    <p className="mt-1 text-sm font-semibold text-base-content">{displayValue(conflict.local_data, conflict.entity)}</p>
                  </div>
                  <div className="rounded-field border border-base-300 bg-base-200/40 p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-base-content/70">Version serveur</p>
                    <p className="mt-1 text-sm font-semibold text-base-content">{displayValue(conflict.server_data, conflict.entity)}</p>
                  </div>
                </div>
                <details className="mt-2 text-xs text-base-content/70">
                  <summary className="cursor-pointer">Voir le détail complet</summary>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div className="break-all">{JSON.stringify(conflict.local_data)}</div>
                    <div className="break-all">{JSON.stringify(conflict.server_data)}</div>
                  </div>
                </details>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => resolve(conflict.id, 'local')}>Garder la mienne</Button>
                  <Button size="sm" variant="outline" onClick={() => resolve(conflict.id, 'server')}>Garder la version serveur</Button>
                  <Button size="sm" variant="ghost" onClick={() => resolve(conflict.id, 'later')}>Décider plus tard</Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
