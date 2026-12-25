import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { Select } from '../../components/Select.jsx';
import { formatScore } from '../../config/labels.js';
import { useToast } from '../../context/ToastContext.jsx';
import { computeAnnualResults, computePeriodEvolution, computePeriodSheet, isPeriodClosed, resolvePeriodSheet, sortStudents } from '../../domain/index.js';
import { exportAnnualExcel, exportPeriodExcel, exportStatisticsExcel, exportStudentExcel } from '../../exports/excel.js';
import { exportAnnualPdf, exportPeriodPdf, exportStatisticsPdf, exportStudentPdf } from '../../exports/pdf.js';
import { DEFAULT_TEMPLATE } from '../../exports/template.js';
import { loadTemplate, saveTemplate } from '../../exports/templateStore.js';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';
import { usePeriodSelection } from '../../hooks/usePeriodSelection.js';
import { TemplateEditor } from './TemplateEditor.jsx';

const DOC_TYPES = [
  { value: 'period-sheet', label: 'Fiche de notes (classe / matière / période)' },
  { value: 'annual-summary', label: 'Récapitulatif annuel (classe / matière)' },
  { value: 'student-report', label: 'Relevé individuel (élève)' },
  { value: 'statistics-report', label: 'Rapport statistique' },
];

export function DocumentsPage() {
  const data = useLocalData();
  const { repos, schoolYears, periods, classes, subjects, courses, students, assessments, grades } = data;
  const [profile] = useLocalProfile();
  const navigate = useNavigate();
  const showToast = useToast();
  const [busy, setBusy] = useState(null);
  const [docType, setDocType] = useState('period-sheet');
  const selection = usePeriodSelection(data);
  const { classGroup, year, yearPeriods, classCourses, classId, courseId, periodId, course, period, subject, select } = selection;

  const stored = useLiveQuery(() => loadTemplate(repos), [repos], { row: null, template: DEFAULT_TEMPLATE });
  const template = stored?.template ?? DEFAULT_TEMPLATE;

  const classStudents = useMemo(
    () => sortStudents(students.filter((item) => item.class_id === classId && item.status !== 'archived')),
    [students, classId],
  );
  const studentId = classStudents.some((s) => s.id === (profile.lastSaisie?.studentId))
    ? profile.lastSaisie.studentId
    : classStudents[0]?.id;
  const student = classStudents.find((item) => item.id === studentId);

  const selectedPeriod = useMemo(() => periods.find((item) => item.id === periodId) ?? null, [periods, periodId]);
  const closed = isPeriodClosed(selectedPeriod);

  const selectedAssessments = useMemo(() => {
    if (closed) {
      const snapshotCourse = selectedPeriod?.snapshot?.courses?.[courseId];
      if (snapshotCourse?.assessments?.length) return snapshotCourse.assessments;
    }
    return assessments
      .filter((item) => item.course_id === courseId && item.period_id === periodId)
      .slice()
      .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.label || '').localeCompare(b.label || ''));
  }, [assessments, courseId, periodId, closed, selectedPeriod]);

  const sheet = useMemo(() => {
    if (!course || !period) return null;
    const live = computePeriodSheet({
      course,
      period: selectedPeriod,
      students: classStudents,
      assessments: assessments.filter((a) => a.course_id === courseId && a.period_id === periodId),
      grades,
    });
    return resolvePeriodSheet({ period: selectedPeriod, courseId, liveSheet: live }).sheet;
  }, [course, period, selectedPeriod, classStudents, assessments, courseId, periodId, grades]);

  const annual = useMemo(() => {
    if (!course || yearPeriods.length === 0) return null;
    const sheets = yearPeriods.map((p) => {
      const live = computePeriodSheet({
        course,
        period: p,
        students: classStudents,
        assessments: assessments.filter((a) => a.course_id === courseId && a.period_id === p.id),
        grades,
      });
      const resolved = resolvePeriodSheet({ period: p, courseId, liveSheet: live }).sheet;
      return { ...resolved, period_id: p.id };
    });
    const result = computeAnnualResults({ course, periods: yearPeriods, sheets });
    const evolution = computePeriodEvolution(yearPeriods, sheets);
    return { result, sheets, periods: yearPeriods, evolution };
  }, [course, courseId, yearPeriods, classStudents, assessments, grades]);

  const meta = {
    class_name: classGroup?.name ?? '',
    subject_name: subject?.name ?? '',
    period_order: period?.order ?? 1,
    year_label: year?.label ?? '',
    coefficient: sheet?.coefficient ?? course?.coefficient ?? 1,
    establishment: profile.establishment ?? '',
    assessments: selectedAssessments,
  };

  const needsPeriod = docType !== 'annual-summary';
  const needsStudent = docType === 'student-report';
  const canExport = Boolean(course && classGroup)
    && (!needsPeriod || Boolean(period && sheet))
    && (!needsStudent || Boolean(student))
    && (docType !== 'annual-summary' || Boolean(annual));

  async function handleExport(kind) {
    if (!canExport) return;
    setBusy(kind);
    try {
      const payload = { sheet, annual, meta, template, student, yearPeriods };
      if (docType === 'period-sheet') {
        if (kind === 'pdf') await exportPeriodPdf(payload); else await exportPeriodExcel(payload);
      } else if (docType === 'annual-summary') {
        if (kind === 'pdf') await exportAnnualPdf(payload); else await exportAnnualExcel(payload);
      } else if (docType === 'student-report') {
        if (kind === 'pdf') await exportStudentPdf(payload); else await exportStudentExcel(payload);
      } else {
        if (kind === 'pdf') await exportStatisticsPdf(payload); else await exportStatisticsExcel(payload);
      }
      showToast(kind === 'pdf' ? 'Document PDF enregistré sur l’appareil.' : 'Classeur Excel enregistré sur l’appareil.');
    } catch (cause) {
      showToast(`Export impossible : ${cause.message}`, 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="Documents" subtitle="Fiches et rapports générés sur l’appareil, sans réseau." />
      {classes.length === 0 || classCourses.length === 0 || yearPeriods.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Préparez une classe, un cours et une période"
          description="Les documents se construisent à partir des notes saisies et du même moteur de calcul."
          actionLabel="Configurer une classe et un cours"
          onAction={() => navigate('/classes')}
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Select name="doc_type" label="Document" value={docType}
                onChange={(event) => setDocType(event.target.value)}
                options={DOC_TYPES} />
              <Select name="class_id" label="Classe" value={classId}
                onChange={(event) => select({ classId: event.target.value, courseId: null })}
                options={classes.map((item) => ({ value: item.id, label: item.name }))} />
              <Select name="course_id" label="Cours" value={courseId ?? ''}
                onChange={(event) => select({ courseId: event.target.value })}
                options={classCourses.map((item) => ({
                  value: item.id,
                  label: subjects.find((s) => s.id === item.subject_id)?.name ?? 'Matière',
                }))} />
              {needsPeriod && (
                <Select name="period_id" label="Période" value={periodId ?? ''}
                  onChange={(event) => select({ periodId: event.target.value })}
                  options={yearPeriods.map((item) => ({ value: item.id, label: `Période ${item.order}${item.status === 'closed' ? ' (clôturée)' : ''}` }))} />
              )}
              {needsStudent && (
                <Select name="student_id" label="Élève" value={studentId ?? ''}
                  onChange={(event) => select({ studentId: event.target.value })}
                  options={classStudents.map((item) => ({ value: item.id, label: `${item.last_name} ${item.first_names}` }))} />
              )}
            </div>
          </Card>

          <Card title="Exporter" description={sheet
            ? `${meta.class_name} — ${meta.subject_name} · ${needsPeriod ? `Période ${meta.period_order} · ` : ''}${sheet.statistics.effectif} élève(s) · moyenne de classe ${formatScore(sheet.statistics.class_average)}`
            : 'Aucun document disponible.'}>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => handleExport('pdf')} disabled={!canExport || busy !== null}>
                <FileText className="size-4" aria-hidden="true" />
                {busy === 'pdf' ? 'Génération…' : 'Télécharger le PDF'}
              </Button>
              <Button variant="outline" onClick={() => handleExport('excel')} disabled={!canExport || busy !== null}>
                <FileSpreadsheet className="size-4" aria-hidden="true" />
                {busy === 'excel' ? 'Génération…' : 'Télécharger le classeur Excel'}
              </Button>
            </div>
          </Card>

          <TemplateEditor template={template} onSave={(next) => saveTemplate(repos, next)} />
        </div>
      )}
    </>
  );
}
