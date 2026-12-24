import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { Input } from '../../components/Input.jsx';
import { Modal } from '../../components/Modal.jsx';
import { Select } from '../../components/Select.jsx';
import { DEFAULT_COEFFICIENT, DEFAULT_FORMULA } from '../../config/defaults.js';
import { useToast } from '../../context/ToastContext.jsx';

export function CourseManager({ classes, subjects, courses, repos }) {
  const showToast = useToast();
  const [subjectOpen, setSubjectOpen] = useState(false);
  const [courseOpen, setCourseOpen] = useState(false);
  const [subjectName, setSubjectName] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [coefficient, setCoefficient] = useState(String(DEFAULT_COEFFICIENT));
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);

  async function saveSubject(event) {
    event.preventDefault();
    if (!subjectName.trim()) return;
    await repos.subject.save({ name: subjectName.trim() });
    setSubjectName('');
    setSubjectOpen(false);
    showToast('Matière ajoutée.');
  }

  async function saveCourse(event) {
    event.preventDefault();
    if (courses.some((course) => course.class_id === classId && course.subject_id === subjectId)) {
      setError('Ce cours existe déjà pour cette classe et cette matière.');
      return;
    }
    await repos.course.save({
      class_id: classId,
      subject_id: subjectId,
      coefficient: Number(coefficient),
      formula: DEFAULT_FORMULA,
    });
    setError('');
    setCourseOpen(false);
    showToast('Cours configuré sur l’appareil.');
  }

  const canCreateCourse = classes.length > 0 && subjects.length > 0;
  return (
    <Card
      title="Matières et cours"
      description="Le coefficient s'applique à la moyenne arrondie de la période."
      actions={
        <>
          <Button size="sm" variant="outline" onClick={() => setSubjectOpen(true)}>
            <Plus className="size-4" aria-hidden="true" /> Matière
          </Button>
          <Button size="sm" onClick={() => { setClassId(classes[0]?.id ?? ''); setSubjectId(subjects[0]?.id ?? ''); setError(''); setCourseOpen(true); }} disabled={!canCreateCourse}>
            <Plus className="size-4" aria-hidden="true" /> Cours
          </Button>
        </>
      }
    >
      {courses.length === 0 && <p className="text-center text-sm text-base-content/70 sm:text-left">Aucun cours configuré.</p>}
      <ul className="divide-y divide-base-300">
        {courses.map((course) => {
          const classGroup = classes.find((item) => item.id === course.class_id);
          const subject = subjects.find((item) => item.id === course.subject_id);
          return (
            <li key={course.id} className="flex flex-col items-stretch gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">{classGroup?.name ?? 'Classe ?'} — {subject?.name ?? 'Matière ?'}</p>
                <p className="text-xs text-base-content/70">Coefficient {course.coefficient}</p>
              </div>
              <Button size="sm" variant="ghost" aria-label="Supprimer le cours" onClick={() => setToDelete(course)}>
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </li>
          );
        })}
      </ul>

      <Modal open={subjectOpen} title="Nouvelle matière" onClose={() => setSubjectOpen(false)}
        footer={<><Button variant="ghost" onClick={() => setSubjectOpen(false)}>Annuler</Button><Button type="submit" form="subject-form">Ajouter</Button></>}>
        <form id="subject-form" onSubmit={saveSubject} className="space-y-4">
          <Input name="name" label="Nom de la matière" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} placeholder="Mathématiques" required />
        </form>
      </Modal>

      <Modal open={courseOpen} title="Nouveau cours" onClose={() => setCourseOpen(false)}
        footer={<><Button variant="ghost" onClick={() => setCourseOpen(false)}>Annuler</Button><Button type="submit" form="course-form">Enregistrer</Button></>}>
        <form id="course-form" onSubmit={saveCourse} className="space-y-4">
          <Select name="class_id" label="Classe" value={classId} onChange={(e) => setClassId(e.target.value)}
            options={classes.map((item) => ({ value: item.id, label: item.name }))} required />
          <Select name="subject_id" label="Matière" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}
            options={subjects.map((item) => ({ value: item.id, label: item.name }))} required />
          <Input name="coefficient" label="Coefficient" type="number" min="0" step="0.5" inputMode="decimal" value={coefficient} onChange={(e) => setCoefficient(e.target.value)} required />
          {error && <p className="text-sm text-error" role="alert">{error}</p>}
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer le cours"
        message="Supprimer ce cours ? Les évaluations et notes associées restent archivées localement."
        confirmLabel="Supprimer"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          const deleted = await repos.course.remove(toDelete.id);
          setToDelete(null);
          showToast('Cours supprimé.', { undo: () => repos.course.save({ ...deleted, deleted_at: undefined }) });
        }}
      />
    </Card>
  );
}
