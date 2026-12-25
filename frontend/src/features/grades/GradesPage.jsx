import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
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
      <PageHeader title="Saisie des notes" subtitle="Chaque note est écrite immédiatement sur l'appareil." />
      {classes.length === 0 || classCourses.length === 0 || yearPeriods.length === 0 ? (
        <EmptyState
          title="Préparez une classe, un cours et une période"
          description="La saisie nécessite au moins une classe, un cours et une période dans la même année scolaire."
          actionLabel="Configurer une classe et un cours"
          onAction={() => navigate('/classes')}
        />
      ) : (
        <Card
          actions={
            <Button size="sm" onClick={() => setAssessmentOpen(true)} disabled={!courseId || !periodId}>
              <Plus className="size-4" aria-hidden="true" /> Évaluation
            </Button>
          }
        >
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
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
          {periodClosed && (
            <div className="mb-4 rounded-box border border-warning/40 bg-warning/10 p-3 text-sm text-base-content">
              {periodLockMessage(period)} Les résultats affichés restent ceux figés à la clôture.
            </div>
          )}

          {classAssessments.length === 0 || classStudents.length === 0 ? (
            <EmptyState
              title="Aucune évaluation à saisir"
              description="Créez une interrogation, un devoir ou une composition pour commencer."
              actionLabel="Créer une évaluation"
              onAction={() => setAssessmentOpen(true)}
            />
          ) : (
            <>
              <div className="mb-3 flex items-end gap-2 lg:hidden">
                <div className="flex-1">
                  <Select name="assessment_id" label="Évaluation" value={mobileAssessmentId ?? ''}
                    onChange={(e) => select({ assessmentId: e.target.value })}
                    options={classAssessments.map((a) => ({ value: a.id, label: `${a.label} (/${a.max_score})` }))} />
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-error"
                  aria-label="Supprimer l’évaluation sélectionnée"
                  title="Supprimer cette évaluation"
                  disabled={periodClosed || !mobileAssessment}
                  onClick={() => mobileAssessment && setToDelete(mobileAssessment)}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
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
