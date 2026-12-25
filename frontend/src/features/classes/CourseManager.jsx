import { useEffect, useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { Input } from '../../components/Input.jsx';
import { Modal } from '../../components/Modal.jsx';
import { Select } from '../../components/Select.jsx';
import { DEFAULT_COEFFICIENT, DEFAULT_FORMULA } from '../../config/defaults.js';
import { useToast } from '../../context/ToastContext.jsx';

export function CourseManager({ activeYear, classes, subjects, courses, repos, openCreateSubject = false, openCreateCourse = false, onCreateHandled }) {
  const showToast = useToast();
  const [subjectOpen, setSubjectOpen] = useState(false);
  const [courseOpen, setCourseOpen] = useState(false);
  const [subjectName, setSubjectName] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [coefficient, setCoefficient] = useState(String(DEFAULT_COEFFICIENT));
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    if (!openCreateSubject) return;
    setSubjectOpen(true);
    onCreateHandled?.();
  }, [openCreateSubject, onCreateHandled]);

  useEffect(() => {
    if (!openCreateCourse) return;
    openCourseModal();
    onCreateHandled?.();
  }, [openCreateCourse, onCreateHandled]);

  const canCreateCourse = classes.length > 0 && subjects.length > 0;

  function openCourseModal(targetClassId = classes[0]?.id ?? '') {
    setClassId(targetClassId);
    setSubjectId(subjects[0]?.id ?? '');
    setCoefficient(String(DEFAULT_COEFFICIENT));
    setError('');
    setCourseOpen(true);
  }

  async function saveSubject(event) {
    event.preventDefault();
    if (!subjectName.trim()) return;
    const saved = await repos.subject.save({ name: subjectName.trim() });
    setSubjectName('');
    setSubjectOpen(false);
    showToast(`Matière « ${saved.name} » ajoutée.`);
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

  return (
    <Card
      title={`Matières et cours · ${activeYear.label}`}
      description="Le coefficient s’applique à la moyenne arrondie de la période."
      actions={
        <>
          <Button size="sm" variant="outline" onClick={() => setSubjectOpen(true)}>
            <Plus className="size-4" aria-hidden="true" /> Ajouter une matière
          </Button>
          <Button size="sm" variant="outline" onClick={() => openCourseModal()} disabled={!canCreateCourse}>
            <Plus className="size-4" aria-hidden="true" /> Configurer un cours
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-base-content/70">Matières disponibles</p>
          {subjects.length === 0 ? (
            <p className="text-sm text-base-content/70">Aucune matière. Ajoutez-en une pour configurer vos cours.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {subjects.map((subject) => {
                const count = courses.filter((course) => course.subject_id === subject.id).length;
                return (
                  <span key={subject.id} className="badge badge-lg gap-1.5 border-base-300 bg-base-200/60 font-medium text-base-content">
                    <BookOpen className="size-3.5 text-primary" aria-hidden="true" />
                    {subject.name}
                    <span className="text-xs text-base-content/70">({count})</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-base-content/70">Cours par classe</p>
          {classes.length === 0 ? (
            <p className="rounded-box border border-dashed border-base-300 bg-base-200/30 p-4 text-center text-sm text-base-content/70">
              Créez une classe pour lui attribuer des matières et des coefficients.
            </p>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {classes.map((classGroup) => {
                const classCourses = courses.filter((course) => course.class_id === classGroup.id);
                return (
                  <div key={classGroup.id} className="rounded-box border border-base-300 bg-base-100 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2 border-b border-base-300 pb-2">
                      <p className="text-sm font-bold text-base-content">{classGroup.name}</p>
                      <Button
                        size="xs"
                        variant="ghost"
                        disabled={!canCreateCourse}
                        onClick={() => openCourseModal(classGroup.id)}
                      >
                        <Plus className="size-3.5" aria-hidden="true" /> Cours
                      </Button>
                    </div>
                    {classCourses.length === 0 ? (
                      <p className="py-2 text-xs text-base-content/70">Aucun cours configuré.</p>
                    ) : (
                      <ul className="divide-y divide-base-300">
                        {classCourses.map((course) => {
                          const subject = subjects.find((item) => item.id === course.subject_id);
                          return (
                            <li key={course.id} className="flex items-center justify-between gap-2 py-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate text-sm font-medium text-base-content">
                                  {subject?.name ?? 'Matière ?'}
                                </span>
                                <span className="badge badge-sm badge-primary badge-outline font-semibold">
                                  coef. {course.coefficient}
                                </span>
                              </div>
                              <Button
                                size="xs"
                                variant="ghost"
                                className="text-error hover:text-error"
                                aria-label={`Supprimer le cours ${subject?.name ?? ''} de ${classGroup.name}`}
                                onClick={() => setToDelete(course)}
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                              </Button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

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
          <Input name="coefficient" label="Coefficient" type="number" min="0" step="0.5" inputMode="decimal" value={coefficient} onChange={(e) => setCoefficient(e.target.value)} required
            hint="Le coefficient pondère la moyenne de période dans la moyenne annuelle." />
          {error && <p className="text-sm text-error" role="alert">{error}</p>}
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer le cours ?"
        message="Supprimer ce cours ? Les évaluations et notes associées restent archivées localement et cette action peut être annulée."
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
