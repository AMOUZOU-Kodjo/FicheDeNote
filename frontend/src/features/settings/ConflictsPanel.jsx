import { useLiveQuery } from 'dexie-react-hooks';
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
  if (!data) return 'supprimé sur le serveur';
  if (entity === 'grade') {
    if (data.status && data.status !== 'present') return GRADE_STATUS_LABELS[data.status] ?? data.status;
    return data.value == null ? 'vide' : String(data.value);
  }
  return data.name ?? data.label ?? data.last_name ?? data.title ?? data.id ?? '—';
}

export function ConflictsPanel() {
  const repos = getRepositories();
  const showToast = useToast();
  const conflicts = useLiveQuery(() => repos.listConflicts(), [repos], []);
  const students = useLiveQuery(() => repos.student.list(), [repos], []);

  async function resolve(id, choice) {
    await repos.resolveConflict(id, choice);
    if (choice === 'local') showToast('Version locale conservée. Elle sera renvoyée à la synchronisation.');
    else if (choice === 'server') showToast('Version serveur appliquée sur cet appareil.');
  }

  async function resolveAll(choice) {
    const count = await repos.resolveAllConflicts(choice);
    showToast(choice === 'local'
      ? `${count} version(s) locale(s) conservée(s) et renvoyée(s) à la synchronisation.`
      : `${count} version(s) serveur appliquée(s) sur cet appareil.`);
  }

  return (
    <Card title="Conflits de synchronisation" description="En cas de conflit, rien n’est écrasé automatiquement. Choisissez la version à garder.">
      {(conflicts ?? []).length === 0 ? (
        <p className="text-sm text-base-content/70">Aucun conflit.</p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 rounded-box border border-base-300 bg-base-200/60 p-2">
            <Button size="sm" variant="outline" onClick={() => resolveAll('server')}>Tout garder (version serveur)</Button>
            <Button size="sm" variant="outline" onClick={() => resolveAll('local')}>Tout garder (ma version)</Button>
          </div>
          {conflicts.map((conflict) => {
            const student = conflict.entity === 'grade'
              ? students?.find((s) => s.id === (conflict.local_data?.student_id ?? conflict.server_data?.student_id))
              : null;
            const subject = student ? ` · ${student.last_name} ${student.first_names}`.trim() : '';
            return (
              <div key={conflict.id} className="rounded-box border border-base-300 bg-base-100 p-3">
                <p className="text-sm font-medium">
                  {ENTITY_LABELS[conflict.entity] ?? conflict.entity}{subject}
                  {' — '}appareil : <span className="font-semibold">{displayValue(conflict.local_data, conflict.entity)}</span>
                  {' | '}serveur : <span className="font-semibold">{displayValue(conflict.server_data, conflict.entity)}</span>
                </p>
                <details className="mt-2 text-xs text-base-content/70">
                  <summary className="cursor-pointer">Voir le détail des deux versions</summary>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div><span className="font-medium">Ma version (appareil)</span><div className="mt-1 break-all">{JSON.stringify(conflict.local_data)}</div></div>
                    <div><span className="font-medium">Version serveur</span><div className="mt-1 break-all">{JSON.stringify(conflict.server_data)}</div></div>
                  </div>
                </details>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => resolve(conflict.id, 'local')}>Garder la mienne</Button>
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
