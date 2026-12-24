import { useState } from 'react';
import { Users } from 'lucide-react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Input } from '../../components/Input.jsx';
import { Modal } from '../../components/Modal.jsx';
import { Select } from '../../components/Select.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function ClassManager({ schoolYears, classes, students, repos, onManageStudents }) {
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [yearId, setYearId] = useState('');
  const [toDelete, setToDelete] = useState(null);

  async function save(event) {
    event.preventDefault();
    if (!name.trim() || !yearId) return;
    await repos.class_group.save({ year_id: yearId, name: name.trim() });
    setName('');
    setOpen(false);
    showToast('Classe enregistrée sur l’appareil.');
  }

  const canCreate = schoolYears.length > 0;
  return (
    <Card
      title="Classes"
      actions={
        <Button size="sm" onClick={() => { setYearId(schoolYears[0]?.id ?? ''); setOpen(true); }} disabled={!canCreate}>
          <Plus className="size-4" aria-hidden="true" /> Classe
        </Button>
      }
    >
      {!canCreate ? (
        <EmptyState title="Créez d'abord une année scolaire" description="Une classe appartient à une année scolaire." />
      ) : classes.length === 0 ? (
        <p className="text-center text-sm text-base-content/70 sm:text-left">Aucune classe pour le moment.</p>
      ) : (
        <ul className="divide-y divide-base-300">
          {classes.map((classGroup) => {
            const year = schoolYears.find((item) => item.id === classGroup.year_id);
            const count = students.filter((student) => student.class_id === classGroup.id).length;
            return (
              <li key={classGroup.id} className="flex flex-col items-stretch gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold">{classGroup.name}</p>
                  <p className="text-xs text-base-content/70">{year?.label ?? 'Année inconnue'} · {count} élève(s)</p>
                </div>
                <div className="flex justify-center gap-2 sm:justify-start">
                  <Button size="sm" variant="outline" aria-label={`Gérer les élèves de ${classGroup.name}`} onClick={() => onManageStudents(classGroup.id)}>
                    <Users className="size-4" aria-hidden="true" /> Élèves
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={`Supprimer ${classGroup.name}`} onClick={() => setToDelete(classGroup)}>
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={open} title="Nouvelle classe" onClose={() => setOpen(false)}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Annuler</Button><Button type="submit" form="class-form">Enregistrer</Button></>}>
        <form id="class-form" onSubmit={save} className="space-y-4">
          <Select name="year_id" label="Année scolaire" value={yearId} onChange={(e) => setYearId(e.target.value)}
            options={schoolYears.map((year) => ({ value: year.id, label: year.label }))} required />
          <Input name="name" label="Nom de la classe" value={name} onChange={(e) => setName(e.target.value)} placeholder="6e A" required />
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer la classe"
        message={`Supprimer ${toDelete?.name ?? ''} ? Les élèves et notes associés restent archivés localement et cette action peut être annulée.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          const deleted = await repos.class_group.remove(toDelete.id);
          setToDelete(null);
          showToast(`${toDelete.name} supprimée.`, {
            undo: () => repos.class_group.save({ ...deleted, deleted_at: undefined }),
          });
        }}
      />
    </Card>
  );
}
