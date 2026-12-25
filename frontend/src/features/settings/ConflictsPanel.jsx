import { useLiveQuery } from 'dexie-react-hooks';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { getRepositories } from '../../db/repositories.js';
import { useToast } from '../../context/ToastContext.jsx';

function label(entity) {
  const map = { school_year: 'Année scolaire', period: 'Période', class_group: 'Classe', subject: 'Matière', course: 'Cours', student: 'Élève', assessment: 'Évaluation', grade: 'Note', template: 'Modèle' };
  return map[entity] ?? entity;
}

function summarize(data) {
  if (!data || typeof data !== 'object') return '—';
  return data.name ?? data.label ?? data.last_name ?? data.id ?? '—';
}

export function ConflictsPanel() {
  const repos = getRepositories();
  const showToast = useToast();
  const conflicts = useLiveQuery(() => repos.listConflicts(), [repos], []);

  async function resolve(id, choice) {
    await repos.resolveConflict(id, choice);
    if (choice === 'local') showToast('Version locale conservée. Elle sera renvoyée à la synchronisation.');
    else if (choice === 'server') showToast('Version serveur appliquée sur cet appareil.');
  }

  return (
    <Card title="Conflits de synchronisation" description="En cas de conflit, rien n’est écrasé automatiquement. Choisissez la version à garder.">
      {(conflicts ?? []).length === 0 ? (
        <p className="text-sm text-base-content/70">Aucun conflit.</p>
      ) : (
        <div className="space-y-3">
          {conflicts.map((conflict) => (
            <div key={conflict.id} className="rounded-box border border-base-300 bg-base-100 p-3">
              <p className="text-sm font-medium">{label(conflict.entity)} · {summarize(conflict.local_data)}</p>
              <div className="mt-2 grid gap-2 text-xs text-base-content/80 sm:grid-cols-2">
                <div><span className="font-medium">Ma version (appareil)</span><div className="mt-1 break-all">{JSON.stringify(conflict.local_data)}</div></div>
                <div><span className="font-medium">Version serveur</span><div className="mt-1 break-all">{JSON.stringify(conflict.server_data)}</div></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => resolve(conflict.id, 'local')}>Garder la mienne</Button>
                <Button size="sm" variant="outline" onClick={() => resolve(conflict.id, 'server')}>Garder la version serveur</Button>
                <Button size="sm" variant="ghost" onClick={() => resolve(conflict.id, 'later')}>Décider plus tard</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
