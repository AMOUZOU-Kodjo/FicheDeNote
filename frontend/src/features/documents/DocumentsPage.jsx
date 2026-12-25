import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  CalendarRange,
  Check,
  FileSpreadsheet,
  FileText,
  Lock,
  UserRound,
} from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Input } from '../../components/Input.jsx';
import { Select } from '../../components/Select.jsx';
import { formatScore } from '../../config/labels.js';
import { useToast } from '../../context/ToastContext.jsx';
import { computeAnnualResults, computePeriodEvolution, computePeriodSheet, isPeriodClosed, resolvePeriodSheet, sortStudents } from '../../domain/index.js';
import { exportAnnualExcel, exportPeriodExcel, exportStatisticsExcel, exportStudentExcel } from '../../exports/excel.js';
import { exportAnnualPdf, exportPeriodPdf, exportStatisticsPdf, exportStudentPdf } from '../../exports/pdf.js';
import { DEFAULT_TEMPLATE, FALLBACK_SCHOOL_NAME } from '../../exports/template.js';
import { loadTemplate, saveTemplate } from '../../exports/templateStore.js';
import { useAutoSave } from '../../hooks/useAutoSave.js';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';
import { usePeriodSelection } from '../../hooks/usePeriodSelection.js';
import { TemplateEditor } from './TemplateEditor.jsx';

const DOC_TYPES = [
  {
    value: 'period-sheet',
    label: 'Fiche de notes',
    hint: 'Classe · matière · période',
    icon: FileText,
  },
  {
    value: 'annual-summary',
    label: 'Récapitulatif annuel',
    hint: 'Toutes les périodes de l’année',
    icon: CalendarRange,
  },
  {
    value: 'student-report',
    label: 'Relevé individuel',
    hint: 'Un élève en détail',
    icon: UserRound,
  },
  {
    value: 'statistics-report',
    label: 'Rapport statistique',
    hint: 'Effectifs, moyennes, répartition',
    icon: BarChart3,
  },
];

export function DocumentsPage() {
  const data = useLocalData();
  const { repos, schoolYears, periods, classes, subjects, courses, students, assessments, grades } = data;
  const [profile, updateProfile] = useLocalProfile();
  const [establishment, setEstablishment] = useState(profile.establishment || FALLBACK_SCHOOL_NAME);
  const autoSaveEstablishment = useAutoSave((value) => updateProfile({ establishment: value }));
  useEffect(() => {
    setEstablishment(profile.establishment || FALLBACK_SCHOOL_NAME);
  }, [profile.establishment]);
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
    establishment,
    assessments: selectedAssessments,
  };

  const needsPeriod = docType !== 'annual-summary';
  const needsStudent = docType === 'student-report';
  const canExport = Boolean(course && classGroup)
    && (!needsPeriod || Boolean(period && sheet))
    && (!needsStudent || Boolean(student))
    && (docType !== 'annual-summary' || Boolean(annual));

  const activeDoc = DOC_TYPES.find((item) => item.value === docType) ?? DOC_TYPES[0];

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
      showToast(`Export impossible : ${cause.message}`, { tone: 'error' });
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-base-content">Documents</h1>
          <p className="mt-1 text-sm text-base-content/70">
            Fiches, relevés et rapports générés sur l’appareil, sans réseau.
          </p>
        </div>
        <Button variant="outline" onClick={() => document.getElementById('modele')?.scrollIntoView({ behavior: 'smooth' })}>
          Personnaliser le modèle
        </Button>
      </div>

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
          <section>
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-base-content/70">1 · Quel document souhaitez-vous ?</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {DOC_TYPES.map(({ value, label, hint, icon: Icon }) => {
                const active = value === docType;
                return (
                  <Button
                    key={value}
                    size="lg"
                    aria-pressed={active}
                    onClick={() => setDocType(value)}
                    variant="outline"
                    className={`h-auto min-h-24 justify-start rounded-box px-4 py-3 text-left shadow-sm ${
                      active ? 'border-primary bg-primary/5 ring-1 ring-primary/40' : 'border-base-300 hover:border-primary/40 hover:bg-primary/5'
                    }`}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-field bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-bold">
                        {label}
                        {active && <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />}
                      </span>
                      <span className="block text-xs font-normal text-base-content/70">
                        {hint}
                      </span>
                    </span>
                  </Button>
                );
              })}
            </div>
          </section>

          <Card title="2 · Contexte du document" description={`${activeDoc.label} — sélectionnez la classe, le cours${needsPeriod ? ' et la période' : ''}${needsStudent ? ' et l’élève' : ''}.`}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input name="establishment" label="Établissement (en-tête)" value={establishment}
                placeholder={FALLBACK_SCHOOL_NAME}
                hint="Enregistré automatiquement sur cet appareil."
                onChange={(event) => {
                  setEstablishment(event.target.value);
                  autoSaveEstablishment(event.target.value);
                }} />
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

            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-box border border-base-300 bg-base-200/50 px-3 py-2.5 text-xs">
              <span className="font-bold text-base-content">{[classGroup?.name, subject?.name].filter(Boolean).join(' · ') || '—'}</span>
              {needsPeriod && <span className="badge badge-sm badge-ghost">Période {period?.order ?? '—'}</span>}
              {needsStudent && student && <span className="badge badge-sm badge-ghost">{student.last_name} {student.first_names}</span>}
              <span className="badge badge-sm badge-ghost">{classStudents.length} élève{classStudents.length > 1 ? 's' : ''}</span>
              {sheet && <span className="badge badge-sm badge-outline text-primary">Moyenne {formatScore(sheet.statistics.class_average)} /20</span>}
              {closed && (
                <span className="badge badge-sm badge-warning gap-1">
                  <Lock className="size-3" aria-hidden="true" /> Résultats figés
                </span>
              )}
            </div>
          </Card>

          <Card
            className="border-l-4 border-l-primary"
            title="3 · Télécharger"
            description={sheet
              ? `A4 portrait · ${meta.class_name} — ${meta.subject_name}${needsPeriod ? ` · Période ${meta.period_order}` : ''} · coefficient ${meta.coefficient}`
              : 'Sélectionnez un contexte pour activer l’export.'}
          >
            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={() => handleExport('pdf')} disabled={!canExport || busy !== null}>
                <FileText className="size-5" aria-hidden="true" />
                {busy === 'pdf' ? 'Génération du PDF…' : `Télécharger le PDF — ${activeDoc.label}`}
              </Button>
              <Button size="lg" variant="outline" onClick={() => handleExport('excel')} disabled={!canExport || busy !== null}>
                <FileSpreadsheet className="size-5" aria-hidden="true" />
                {busy === 'excel' ? 'Génération du classeur…' : 'Télécharger le classeur Excel'}
              </Button>
              <span className="text-xs text-base-content/70">Généré localement avec le moteur de calcul du carnet.</span>
            </div>
          </Card>

          <TemplateEditor
            template={template}
            establishment={establishment}
            context={{
              className: classGroup?.name,
              subjectName: subject?.name,
              periodLabel: needsPeriod && period ? `Période ${period.order}` : null,
              yearLabel: year?.label,
            }}
            onSave={(next) => saveTemplate(repos, next)}
          />
        </div>
      )}
    </>
  );
}
