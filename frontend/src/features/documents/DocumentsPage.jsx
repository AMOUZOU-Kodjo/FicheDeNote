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
import { computePeriodSheet } from '../../domain/index.js';
import { exportPeriodExcel } from '../../exports/excel.js';
import { exportPeriodPdf } from '../../exports/pdf.js';
import { DEFAULT_TEMPLATE } from '../../exports/template.js';
import { loadTemplate, saveTemplate } from '../../exports/templateStore.js';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';
import { usePeriodSelection } from '../../hooks/usePeriodSelection.js';
import { TemplateEditor } from './TemplateEditor.jsx';

export function DocumentsPage() {
  const data = useLocalData();
  const { repos, schoolYears, periods, classes, subjects, courses, students, assessments, grades } = data;
  const [profile] = useLocalProfile();
  const navigate = useNavigate();
  const showToast = useToast();
  const [busy, setBusy] = useState(null);
  const selection = usePeriodSelection(data);
  const { classGroup, year, yearPeriods, classCourses, classId, courseId, periodId, course, period, subject, select } = selection;

  const stored = useLiveQuery(() => loadTemplate(repos), [repos], { row: null, template: DEFAULT_TEMPLATE });
  const template = stored?.template ?? DEFAULT_TEMPLATE;

  const sheet = useMemo(
    () =>
      courseId && periodId
        ? computePeriodSheet({
            course,
            period,
            students: students.filter((item) => item.class_id === classId && item.status !== 'archived'),
            assessments: assessments.filter((item) => item.course_id === courseId && item.period_id === periodId),
            grades,
          })
        : null,
    [course, period, classId, courseId, periodId, students, assessments, grades],
  );

  const selectedAssessments = assessments
    .filter((item) => item.course_id === courseId && item.period_id === periodId)
    .slice()
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.label || '').localeCompare(b.label || ''));

  const meta = {
    class_name: classGroup?.name ?? '',
    subject_name: subject?.name ?? '',
    period_order: period?.order ?? 1,
    year_label: year?.label ?? '',
    coefficient: sheet?.coefficient ?? course?.coefficient ?? 1,
    establishment: profile.establishment ?? '',
    assessments: selectedAssessments,
  };

  async function handleExport(kind) {
    if (!sheet) return;
    setBusy(kind);
    try {
      if (kind === 'pdf') await exportPeriodPdf({ sheet, meta, template });
      else await exportPeriodExcel({ sheet, meta, template });
      showToast(kind === 'pdf' ? 'Fiche PDF enregistrée sur l’appareil.' : 'Classeur Excel enregistré sur l’appareil.');
    } catch (cause) {
      showToast(`Export impossible : ${cause.message}`, 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="Documents" subtitle="Fiches PDF et classeurs Excel générés sur l’appareil, sans réseau." />
      {classes.length === 0 || classCourses.length === 0 || yearPeriods.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Préparez une classe, un cours et une période"
          description="Les fiches se construisent à partir des notes saisies et du même moteur de calcul."
          actionLabel="Configurer une classe et un cours"
          onAction={() => navigate('/classes')}
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <div className="grid gap-3 sm:grid-cols-3">
              <Select name="class_id" label="Classe" value={classId}
                onChange={(event) => select({ classId: event.target.value, courseId: null })}
                options={classes.map((item) => ({ value: item.id, label: item.name }))} />
              <Select name="course_id" label="Cours" value={courseId ?? ''}
                onChange={(event) => select({ courseId: event.target.value })}
                options={classCourses.map((item) => ({
                  value: item.id,
                  label: subjects.find((s) => s.id === item.subject_id)?.name ?? 'Matière',
                }))} />
              <Select name="period_id" label="Période" value={periodId ?? ''}
                onChange={(event) => select({ periodId: event.target.value })}
                options={yearPeriods.map((item) => ({ value: item.id, label: `Période ${item.order}` }))} />
            </div>
          </Card>

          <Card title="Fiche de notes" description={sheet
            ? `${meta.class_name} — ${meta.subject_name} · Période ${meta.period_order} · ${sheet.statistics.effectif} élève(s) · moyenne de classe ${formatScore(sheet.statistics.class_average)}`
            : 'Aucune fiche disponible.'}>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => handleExport('pdf')} disabled={!sheet || busy !== null}>
                <FileText className="size-4" aria-hidden="true" />
                {busy === 'pdf' ? 'Génération…' : 'Télécharger la fiche PDF'}
              </Button>
              <Button variant="outline" onClick={() => handleExport('excel')} disabled={!sheet || busy !== null}>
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
