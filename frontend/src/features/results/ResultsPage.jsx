import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileText } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { Select } from '../../components/Select.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { ASSESSMENT_TYPE_LABELS, ASSESSMENT_TYPE_SHORT, FLAG_LABELS, GRADE_STATUS_LABELS, formatRank, formatScore } from '../../config/labels.js';
import { useToast } from '../../context/ToastContext.jsx';
import { computePeriodEvolution, computePeriodSheet, isPeriodClosed, resolvePeriodSheet } from '../../domain/index.js';
import { DEFAULT_TEMPLATE, FALLBACK_SCHOOL_NAME } from '../../exports/template.js';
import { loadTemplate } from '../../exports/templateStore.js';
import { exportPeriodPdf } from '../../exports/pdf.js';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';
import { usePeriodSelection } from '../../hooks/usePeriodSelection.js';

function sexLabel(sex) {
  if (sex === 'M') return 'Garçons';
  if (sex === 'F') return 'Filles';
  return 'Non précisé';
}

export function ResultsPage() {
  const data = useLocalData();
  const { schoolYears, periods, classes, subjects, courses, students, assessments, grades } = data;
  const navigate = useNavigate();
  const showToast = useToast();
  const [profile] = useLocalProfile();
  const [busy, setBusy] = useState(false);
  const {
    classGroup, yearPeriods, classCourses, classId, courseId, periodId, course, period, subject, select,
  } = usePeriodSelection(data);
  const storedTemplate = useLiveQuery(() => loadTemplate(data.repos), [data.repos], { row: null, template: DEFAULT_TEMPLATE });

  const selectedPeriod = useMemo(() => periods.find((item) => item.id === periodId) ?? null, [periods, periodId]);
  const closed = isPeriodClosed(selectedPeriod);

  const selectedAssessments = useMemo(() => {
    if (closed) {
      const snapshotCourse = selectedPeriod?.snapshot?.courses?.[courseId];
      if (snapshotCourse?.assessments?.length) return snapshotCourse.assessments;
    }
    return assessments
      .filter((a) => a.course_id === courseId && a.period_id === periodId)
      .slice()
      .sort(
        (a, b) =>
          ['interrogation', 'devoir', 'composition'].indexOf(a.type) - ['interrogation', 'devoir', 'composition'].indexOf(b.type)
          || String(a.label ?? '').localeCompare(String(b.label ?? ''), 'fr')
          || String(a.date ?? '').localeCompare(String(b.date ?? '')),
      );
  }, [assessments, courseId, periodId, closed, selectedPeriod]);

  const sheet = useMemo(() => {
    if (!classGroup || !courseId || !periodId) return null;
    const live = computePeriodSheet({
      course: courses.find((item) => item.id === courseId),
      period: selectedPeriod,
      students: students.filter((item) => item.class_id === classId),
      assessments: assessments.filter((a) => a.course_id === courseId && a.period_id === periodId),
      grades,
    });
    return resolvePeriodSheet({ period: selectedPeriod, courseId, liveSheet: live }).sheet;
  }, [classGroup, courseId, periodId, courses, selectedPeriod, students, classId, assessments, grades]);

  const evolution = useMemo(() => {
    if (!courseId) return [];
    const course = courses.find((item) => item.id === courseId);
    const sheets = yearPeriods.map((p) => {
      const live = computePeriodSheet({
        course,
        period: p,
        students: students.filter((item) => item.class_id === classId),
        assessments: assessments.filter((a) => a.course_id === courseId && a.period_id === p.id),
        grades,
      });
      const resolved = resolvePeriodSheet({ period: p, courseId, liveSheet: live }).sheet;
      return { ...resolved, period_id: p.id };
    });
    return computePeriodEvolution(yearPeriods, sheets);
  }, [courseId, courses, yearPeriods, students, classId, assessments, grades]);

  const columns = [
    { key: 'rank', label: 'Rang', render: (row) => formatRank(row.rank, row.mention) },
    { key: 'name', label: 'Nom et prénoms', render: (row) => `${row.last_name} ${row.first_names}` },
    ...selectedAssessments.map((assessment) => ({
      key: `assessment-${assessment.id}`,
      label: `${ASSESSMENT_TYPE_SHORT[assessment.type] ?? ASSESSMENT_TYPE_LABELS[assessment.type]} ${assessment.label ?? ''}`.trim(),
      headerTitle: `${ASSESSMENT_TYPE_LABELS[assessment.type]} · ${assessment.label ?? ''} (/${assessment.max_score})`,
      render: (row) => {
        const grade = row.grades?.[assessment.id];
        if (!grade) return '—';
        if (grade.status && grade.status !== 'present') {
          if (grade.status === 'absent_unjustified') return '00,00';
          return GRADE_STATUS_LABELS[grade.status] ?? grade.status;
        }
        if (grade.raw === null || grade.raw === undefined) return '—';
        return formatScore(grade.raw);
      },
    })),
    { key: 'mc', label: 'MC', render: (row) => formatScore(row.mc) },
    { key: 'compo', label: 'Compo', render: (row) => formatScore(row.composition) },
    { key: 'moyenne', label: 'Moyenne', render: (row) => formatScore(row.moyenne) },
    { key: 'total', label: 'Total', render: (row) => formatScore(row.total) },
    { key: 'appreciation', label: 'Appréciation', render: (row) => row.appreciation ?? '—' },
    {
      key: 'flags',
      label: 'Mention',
      render: (row) => (row.flags.length ? row.flags.map((flag) => FLAG_LABELS[flag] ?? flag).join(', ') : '—'),
    },
  ];

  const bySex = sheet?.statistics?.by_sex ?? {};

  async function downloadFichePdf() {
    if (!sheet || busy) return;
    setBusy(true);
    try {
      const meta = {
        class_name: classGroup?.name ?? '',
        subject_name: subject?.name ?? '',
        period_order: selectedPeriod?.order ?? 1,
        year_label: schoolYears.find((item) => item.id === classGroup?.year_id)?.label ?? '',
        coefficient: sheet.coefficient ?? course?.coefficient ?? 1,
        establishment: profile.establishment || FALLBACK_SCHOOL_NAME,
        assessments: selectedAssessments,
      };
      await exportPeriodPdf({ sheet, meta, template: storedTemplate?.template ?? DEFAULT_TEMPLATE });
      showToast('Fiche de notes PDF enregistrée sur l’appareil.');
    } catch (cause) {
      showToast(`Export impossible : ${cause.message}`, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Résultats"
        subtitle="Moyennes, rangs, statistiques et historique calculés à partir des notes enregistrées."
        actions={sheet && (
          <Button onClick={downloadFichePdf} disabled={busy}>
            <FileText className="size-4" aria-hidden="true" />
            {busy ? 'Génération du PDF…' : 'Télécharger la fiche de notes en PDF'}
          </Button>
        )}
      />
      {!sheet ? (
        <EmptyState
          title="Aucun résultat à afficher"
          description="Choisissez une classe, un cours et une période après avoir saisi des notes."
          actionLabel="Aller à la saisie"
          onAction={() => navigate('/grades')}
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <div className="grid gap-3 sm:grid-cols-3">
              <Select name="class_id" label="Classe" value={classId ?? ''} onChange={(e) => select({ classId: e.target.value, courseId: null })}
                options={classes.map((c) => ({ value: c.id, label: c.name }))} />
              <Select name="course_id" label="Cours" value={courseId ?? ''} onChange={(e) => select({ courseId: e.target.value })}
                options={classCourses.map((c) => ({
                  value: c.id,
                  label: subjects.find((s) => s.id === c.subject_id)?.name ?? 'Matière',
                }))} />
              <Select name="period_id" label="Période" value={periodId ?? ''} onChange={(e) => select({ periodId: e.target.value })}
                options={yearPeriods.map((p) => ({ value: p.id, label: `Période ${p.order}${p.status === 'closed' ? ' (clôturée)' : ''}` }))} />
            </div>
            {closed && (
              <p className="mt-3 rounded-box border border-warning/40 bg-warning/10 p-3 text-sm">
                Période clôturée : les résultats affichés sont figés (snapshot). Les modifications de notes sont bloquées tant que la période n’est pas rouverte.
              </p>
            )}
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Moyenne de classe" value={formatScore(sheet.statistics.class_average)} />
            <StatCard label="Plus forte moyenne" value={formatScore(sheet.statistics.highest)} tone="success" />
            <StatCard label="Plus faible moyenne" value={formatScore(sheet.statistics.lowest)} tone="warning" />
            <StatCard label="Taux ≥ 10" value={sheet.statistics.rate_ge_10 === null ? '—' : `${formatScore(sheet.statistics.rate_ge_10)} %`} />
            <StatCard label="Non classés" value={String(sheet.statistics.non_classes)} tone="error" />
          </div>

          <Card title="Fiche de notes" description="Les calculs proviennent du moteur unique et ne dépendent pas du réseau.">
            <DataTable columns={columns} rows={sheet.rows} rowKey={(row) => row.student_id} />
          </Card>

          <Card title="Statistiques avancées" description="Répartition par tranches et par sexe pour la période sélectionnée.">
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <h3 className="mb-2 text-sm font-semibold">Répartition par tranche</h3>
                <ul className="space-y-1 text-sm">
                  {sheet.statistics.brackets.map((bracket) => (
                    <li key={bracket.label} className="flex items-center justify-between rounded-box bg-base-200 px-3 py-2">
                      <span>{bracket.label}</span>
                      <span className="font-medium">{bracket.count}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-base-content/70">
                  &lt; 10 : {sheet.statistics.count_lt_10 ?? '—'} ({formatScore(sheet.statistics.rate_lt_10)} %) · ≥ 10 : {sheet.statistics.count_ge_10} ({formatScore(sheet.statistics.rate_ge_10)} %)
                </p>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold">Détail par sexe</h3>
                <div className="overflow-x-auto">
                  <table className="table table-sm">
                    <thead><tr><th>Groupe</th><th>Effectif</th><th>Évalués</th><th>Non classés</th><th>Moyenne</th></tr></thead>
                    <tbody>
                      {Object.keys(bySex).length === 0 ? (
                        <tr><td colSpan={5} className="text-base-content/70">Aucune donnée.</td></tr>
                      ) : Object.entries(bySex).map(([sex, value]) => (
                        <tr key={sex}>
                          <td>{sexLabel(sex)}</td>
                          <td>{value.effectif}</td>
                          <td>{value.evalues}</td>
                          <td>{value.non_classes}</td>
                          <td>{formatScore(value.average)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </Card>

          <Card title="Historique par période" description="Évolution des résultats sur les périodes de l’année (les périodes clôturées restent figées).">
            <div className="overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr><th>Période</th><th>Statut</th><th>Évalués</th><th>Moyenne classe</th><th>Taux ≥ 10</th><th>Plus forte</th><th>Plus faible</th></tr>
                </thead>
                <tbody>
                  {evolution.map((row) => (
                    <tr key={row.period_id} className={row.period_id === periodId ? 'bg-primary/5' : ''}>
                      <td>Période {row.order}</td>
                      <td>{row.status === 'closed' ? 'Clôturée' : 'Ouverte'}</td>
                      <td>{row.evalues}</td>
                      <td>{formatScore(row.class_average)}</td>
                      <td>{row.rate_ge_10 === null ? '—' : `${formatScore(row.rate_ge_10)} %`}</td>
                      <td>{formatScore(row.highest)}</td>
                      <td>{formatScore(row.lowest)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
