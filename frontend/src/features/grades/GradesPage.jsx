import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ClipboardPenLine, Lock, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { Select } from '../../components/Select.jsx';
import { GRADE_STATUSES, isPeriodClosed, periodLockMessage, sortStudents } from '../../domain/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';
import { AssessmentDialog } from './AssessmentDialog.jsx';
import { GradeGrid } from './GradeGrid.jsx';
import { GradeList } from './GradeList.jsx';

function isFilled(grade) {
  if (!grade) return false;
  if (grade.status && grade.status !== 'present') return true;
  return grade.value !== null && grade.value !== undefined && grade.value !== '';
}

export function GradesPage() {
  const { repos, schoolYears, periods, classes, subjects, courses, students, assessments, grades } = useLocalData();
  const [profile, updateProfile] = useLocalProfile();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const [assessmentOpen, setAssessmentOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const saved = profile.lastSaisie ?? {};
  const classId = classes.find((c) => c.id === (params.get('course') ? courses.find((co) => co.id === params.get('course'))?.class_id : saved.classId))?.id ?? classes[0]?.id;
  const classGroup = classes.find((c) => c.id === classId);
  const year = schoolYears.find((y) => y.id === classGroup?.year_id);
  const yearPeriods = periods.filter((p) => p.year_id === year?.id).sort((a, b) => a.order - b.order);
  const classCourses = courses.filter((c) => c.class_id === classId);
  const courseId = classCourses.some((c) => c.id === (params.get('course') ?? saved.courseId))
    ? (params.get('course') ?? saved.courseId)
    : classCourses[0]?.id;
  const selectedCourse = classCourses.find((c) => c.id === courseId);
  const subjectName = subjects.find((s) => s.id === selectedCourse?.subject_id)?.name ?? 'Matière';
  const periodId = yearPeriods.some((p) => p.id === (params.get('period') ?? saved.periodId))
    ? (params.get('period') ?? saved.periodId)
    : yearPeriods[0]?.id;

  const classAssessments = useMemo(
    () => assessments.filter((a) => a.course_id === courseId && a.period_id === periodId),
    [assessments, courseId, periodId],
  );
  const mobileAssessmentId = classAssessments.some((a) => a.id === saved.assessmentId)
    ? saved.assessmentId
    : classAssessments[0]?.id;
  const mobileAssessment = classAssessments.find((a) => a.id === mobileAssessmentId);
  const period = yearPeriods.find((p) => p.id === periodId);
  const periodClosed = isPeriodClosed(period);

  const classStudents = useMemo(
    () => sortStudents(students.filter((s) => s.class_id === classId && s.status !== 'archived')),
    [students, classId],
  );
  const gradesByKey = useMemo(
    () => Object.fromEntries(grades.map((grade) => [`${grade.assessment_id}\u0000${grade.student_id}`, grade])),
    [grades],
  );
  const totalCells = classAssessments.length * classStudents.length;
  const filledCount = useMemo(() => classAssessments.reduce(
    (total, assessment) => total + classStudents.filter((student) =>
      isFilled(gradesByKey[`${assessment.id}\u0000${student.id}`]),
    ).length,
    0,
  ), [classAssessments, classStudents, gradesByKey]);
  const progress = totalCells > 0 ? Math.round((filledCount / totalCells) * 100) : 0;

  function select(patch) {
    updateProfile({ lastSaisie: { ...saved, ...patch } });
  }

  async function handleGradeChange(assessment, student, next) {
    if (periodClosed) {
      showToast(periodLockMessage(period), { tone: 'error' });
      return;
    }
    const key = `${assessment.id}\u0000${student.id}`;
    const previous = gradesByKey[key];
    try {
      await repos.saveGrade({
        assessment_id: assessment.id,
        student_id: student.id,
        value: next.value,
        status: next.status ?? GRADE_STATUSES.PRESENT,
      });
      select({ classId, courseId, periodId, assessmentId: assessment.id });
      showToast('Note enregistrée sur l’appareil.', {
        undo: async () => {
          try {
            await repos.saveGrade({
              assessment_id: assessment.id,
              student_id: student.id,
              value: previous?.value ?? null,
              status: previous?.status ?? GRADE_STATUSES.PRESENT,
            });
          } catch (e) {
            showToast(e?.userMessage ?? 'Impossible d’annuler : la période est clôturée.', { tone: 'error' });
          }
        },
      });
    } catch (e) {
      showToast(e?.userMessage ?? 'Impossible d’enregistrer la note sur cet appareil.', { tone: 'error' });
    }
  }

  async function confirmDeleteAssessment() {
    const assessment = toDelete;
    if (!assessment) return;
    try {
      const deleted = await repos.assessment.remove(assessment.id);
      setToDelete(null);
      showToast(`Évaluation « ${assessment.label} » supprimée. Les notes associées restent archivées localement.`, {
        undo: async () => {
          try {
            await repos.assessment.save({ ...deleted, deleted_at: null });
          } catch (e) {
            showToast(e?.userMessage ?? 'Impossible d’annuler la suppression.', { tone: 'error' });
          }
        },
      });
    } catch (e) {
      setToDelete(null);
      showToast(e?.userMessage ?? 'Impossible de supprimer cette évaluation.', { tone: 'error' });
    }
  }

  return (
    <>
      <PageHeader
        title="Saisie des notes"
        subtitle="Chaque note est enregistrée immédiatement sur l’appareil, même hors connexion."
        actions={
          <Button onClick={() => setAssessmentOpen(true)} disabled={!courseId || !periodId || periodClosed}>
            <Plus className="size-4" aria-hidden="true" /> Créer une évaluation
          </Button>
        }
      />
      {classes.length === 0 || classCourses.length === 0 || yearPeriods.length === 0 ? (
        <EmptyState
          title="Préparez une classe, un cours et une période"
          description="La saisie nécessite au moins une classe, un cours et une période dans la même année scolaire."
          actionLabel="Configurer une classe et un cours"
          actionVariant="outline"
          onAction={() => navigate('/classes')}
        />
      ) : (
        <>
          <section className="mb-5 overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 bg-base-200/50 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-field bg-primary/10 text-primary">
                  <ClipboardPenLine className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-base-content">{classGroup?.name ?? '—'} · {subjectName}</p>
                  <p className="text-xs text-base-content/70">
                    Période {period?.order ?? '—'} · Coefficient {selectedCourse?.coefficient ?? '—'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`badge badge-sm ${periodClosed ? 'badge-warning' : 'badge-outline text-primary'}`}>
                  {periodClosed ? 'Clôturée' : 'Ouverte'}
                </span>
                <span className="badge badge-sm badge-ghost">{classStudents.length} élève{classStudents.length > 1 ? 's' : ''}</span>
              </div>
            </div>

            <div className="grid gap-3 p-4 sm:grid-cols-3 sm:p-5">
              <Select name="class_id" label="Classe" value={classId} onChange={(e) => select({ classId: e.target.value, courseId: null })}
                options={classes.map((c) => ({ value: c.id, label: c.name }))} />
              <Select name="course_id" label="Cours" value={courseId ?? ''} onChange={(e) => select({ courseId: e.target.value })}
                options={classCourses.map((c) => ({
                  value: c.id,
                  label: subjects.find((s) => s.id === c.subject_id)?.name ?? 'Matière',
                }))} />
              <Select name="period_id" label="Période" value={periodId ?? ''} onChange={(e) => select({ periodId: e.target.value })}
                options={yearPeriods.map((p) => ({ value: p.id, label: `Période ${p.order}${p.status === 'closed' ? ' (clôturée)' : ''}` }))} />
            </div>

            {totalCells > 0 && (
              <div className="flex flex-wrap items-center gap-3 border-t border-base-300 px-4 py-2.5 text-xs text-base-content/70 sm:px-5">
                <span className="font-semibold text-base-content">{filledCount} / {totalCells} notes saisies</span>
                <progress className="progress progress-primary h-2 flex-1" value={filledCount} max={totalCells} />
                <span className="font-semibold tabular-nums text-primary">{progress} %</span>
              </div>
            )}
          </section>

          {periodClosed && (
            <div className="mb-5 flex items-start gap-3 rounded-box border border-warning/40 bg-warning/10 p-4">
              <Lock className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold text-base-content">Période clôturée</p>
                <p className="text-base-content/80">{periodLockMessage(period)} Les résultats affichés restent ceux figés à la clôture.</p>
              </div>
            </div>
          )}

          <Card>
            {classAssessments.length === 0 || classStudents.length === 0 ? (
              <EmptyState
                icon={ClipboardPenLine}
                title="Aucune évaluation à saisir"
                description="Créez une interrogation, un devoir ou une composition pour commencer."
                actionLabel={periodClosed ? undefined : 'Créer une évaluation'}
                actionVariant="outline"
                onAction={periodClosed ? undefined : () => setAssessmentOpen(true)}
              />
            ) : (
              <>
                <div className="mb-3 lg:hidden">
                  <Select name="assessment_id" label="Évaluation" value={mobileAssessmentId ?? ''}
                    onChange={(e) => select({ assessmentId: e.target.value })}
                    options={classAssessments.map((a) => ({ value: a.id, label: `${a.label} (/${a.max_score})` }))} />
                </div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-base-300 pb-3">
                  <div>
                    <h2 className="text-base font-semibold">Grille de saisie</h2>
                    <p className="text-xs text-base-content/70">Saisissez la note, Entrée pour l’élève suivant · « ⋯ » pour une absence ou une dispense</p>
                  </div>
                  <div className="flex items-center gap-2 lg:hidden">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-error"
                      aria-label="Supprimer l’évaluation sélectionnée"
                      title="Supprimer cette évaluation"
                      disabled={periodClosed || !mobileAssessment}
                      onClick={() => mobileAssessment && setToDelete(mobileAssessment)}
                    >
                      <Trash2 className="size-4" aria-hidden="true" /> Retirer
                    </Button>
                  </div>
                </div>
                <div className="hidden lg:block">
                  <GradeGrid
                    students={classStudents}
                    assessments={classAssessments}
                    gradesByKey={gradesByKey}
                    onGradeChange={handleGradeChange}
                    onDeleteAssessment={setToDelete}
                    disabled={periodClosed}
                  />
                </div>
                <div className="lg:hidden">
                  <GradeList
                    students={classStudents}
                    assessment={mobileAssessment}
                    gradesByKey={gradesByKey}
                    onGradeChange={handleGradeChange}
                    disabled={periodClosed}
                  />
                </div>
              </>
            )}
          </Card>
        </>
      )}
      <AssessmentDialog
        open={assessmentOpen}
        onClose={() => setAssessmentOpen(false)}
        courseId={courseId}
        periodId={periodId}
        repos={repos}
      />
      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer l’évaluation"
        message={`Supprimer « ${toDelete?.label ?? ''} » et ses notes ? Les notes associées restent archivées sur l’appareil et cette action peut être annulée. Les moyennes seront recalculées sans cette évaluation.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDeleteAssessment}
      />
    </>
  );
}
