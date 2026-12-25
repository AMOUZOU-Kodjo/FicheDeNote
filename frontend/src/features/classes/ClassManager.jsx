import { useEffect, useState } from 'react';
import { ClipboardPenLine, Plus, School, Trash2, Users } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { Input } from '../../components/Input.jsx';
import { Modal } from '../../components/Modal.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function ClassManager({ activeYear, classes, students, courses, repos, onManageStudents, onOpenSaisie, openCreate = false, onCreateHandled }) {
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    if (!openCreate) return;
    setOpen(true);
    onCreateHandled?.();
  }, [openCreate, onCreateHandled]);

  async function save(event) {
    event.preventDefault();
    if (!name.trim()) return;
    const saved = await repos.class_group.save({ year_id: activeYear.id, name: name.trim() });
    setName('');
    setOpen(false);
    showToast(`Classe « ${saved.name} » créée.`);
  }

  return (
    <Card
      title={`Classes · ${activeYear.label}`}
      description="Chaque classe regroupe ses élèves et ses cours."
      actions={
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <Plus className="size-4" aria-hidden="true" /> Créer une classe
        </Button>
      }
    >
      {classes.length === 0 ? (
        <p className="rounded-box border border-dashed border-base-300 bg-base-200/30 p-4 text-center text-sm text-base-content/70">
          Aucune classe pour cette année. Créez votre première classe.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {classes.map((classGroup) => {
            const studentCount = students.filter((student) => student.class_id === classGroup.id).length;
            const courseCount = courses.filter((course) => course.class_id === classGroup.id).length;
            return (
              <li key={classGroup.id} className="flex flex-wrap items-center justify-between gap-3 rounded-box border border-base-300 bg-base-100 p-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-field bg-primary/10 text-primary">
                    <School className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-base-content">{classGroup.name}</p>
                    <p className="mt-0.5 text-xs text-base-content/70">
                      {studentCount} élève{studentCount > 1 ? 's' : ''} · {courseCount} cours
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button size="xs" variant="outline" onClick={() => onManageStudents(classGroup.id)}>
                    <Users className="size-3.5" aria-hidden="true" /> Élèves
                  </Button>
                  {courseCount > 0 && (
                    <Button size="xs" variant="ghost" onClick={() => onOpenSaisie(classGroup.id)}>
                      <ClipboardPenLine className="size-3.5" aria-hidden="true" /> Saisir
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-error hover:text-error"
                    aria-label={`Supprimer ${classGroup.name}`}
                    onClick={() => setToDelete(classGroup)}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={open} title="Nouvelle classe" onClose={() => setOpen(false)}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Annuler</Button><Button type="submit" form="class-form">Créer la classe</Button></>}>
        <form id="class-form" onSubmit={save} className="space-y-4">
          <p className="text-xs text-base-content/70">Année scolaire : <span className="font-semibold text-base-content">{activeYear.label}</span></p>
          <Input name="name" label="Nom de la classe" value={name} onChange={(e) => setName(e.target.value)} placeholder="6e A" required />
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer la classe ?"
        message={`Supprimer « ${toDelete?.name ?? ''} » ? Les élèves et notes associés restent archivés sur l’appareil et cette action peut être annulée.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          const deleted = await repos.class_group.remove(toDelete.id);
          setToDelete(null);
          showToast(`Classe « ${deleted.name} » supprimée.`, {
            undo: () => repos.class_group.save({ ...deleted, deleted_at: undefined }),
          });
        }}
      />
    </Card>
  );
}
