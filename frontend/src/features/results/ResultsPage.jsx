import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/Card.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { Select } from '../../components/Select.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { ASSESSMENT_TYPE_LABELS, ASSESSMENT_TYPE_SHORT, FLAG_LABELS, GRADE_STATUS_LABELS, formatRank, formatScore } from '../../config/labels.js';
import { computePeriodSheet } from '../../domain/index.js';
import { useLocalData } from '../../hooks/useLocalData.js';
import { usePeriodSelection } from '../../hooks/usePeriodSelection.js';

export function ResultsPage() {
  const data = useLocalData();
  const { schoolYears, periods, classes, subjects, courses, students, assessments, grades } = data;
  const navigate = useNavigate();
  const {
    classGroup, yearPeriods, classCourses, classId, courseId, periodId, select,
  } = usePeriodSelection(data);

  const selectedAssessments = useMemo(
    () => assessments
      .filter((a) => a.course_id === courseId && a.period_id === periodId)
      .slice()
      .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.label || '').localeCompare(b.label || '')),
    [assessments, courseId, periodId],
  );

  const sheet = useMemo(
    () =>
      courseId && periodId
        ? computePeriodSheet({
            course: classCourses.find((c) => c.id === courseId),
            period: yearPeriods.find((p) => p.id === periodId),
            students: students.filter((s) => s.class_id === classId && s.status !== 'archived'),
            assessments: selectedAssessments,
            grades,
          })
        : null,
    [courseId, periodId, classId, classCourses, yearPeriods, students, selectedAssessments, grades],
  );

  const shortLabels = useMemo(() => {
    const totals = {};
    for (const a of selectedAssessments) totals[a.type] = (totals[a.type] ?? 0) + 1;
    const seen = {};
    return Object.fromEntries(selectedAssessments.map((a) => {
      const short = ASSESSMENT_TYPE_SHORT[a.type] ?? (ASSESSMENT_TYPE_LABELS[a.type]?.slice(0, 1) ?? 'N');
      seen[a.type] = (seen[a.type] ?? 0) + 1;
      return [a.id, totals[a.type] > 1 ? `${short}${seen[a.type]}` : short];
    }));
  }, [selectedAssessments]);

  function renderGrade(row, assessmentId) {
    const grade = row.grades?.[assessmentId];
    if (!grade) return '—';
    if (grade.status && grade.status !== 'present') {
      if (grade.status === 'absent_unjustified') return '00,00';
      return GRADE_STATUS_LABELS[grade.status] ?? '—';
    }
    if (grade.raw === null || grade.raw === undefined) return '—';
    return formatScore(grade.raw);
  }

  const columns = [
    { key: 'rank', label: 'Rang', render: (row) => formatRank(row.rank, row.mention) },
    { key: 'name', label: 'Élève', render: (row) => `${row.last_name} ${row.first_names}` },
    ...selectedAssessments.map((assessment) => ({
      key: `assessment-${assessment.id}`,
      label: `${shortLabels[assessment.id] ?? assessment.label} /${assessment.max_score}`,
      align: 'right',
      render: (row) => renderGrade(row, assessment.id),
    })),
    { key: 'mc', label: 'MC', align: 'right', render: (row) => formatScore(row.mc) },
    { key: 'moyenne', label: 'Moyenne', align: 'right', render: (row) => formatScore(row.moyenne) },
    { key: 'total', label: 'Total', align: 'right', render: (row) => formatScore(row.total) },
    { key: 'appreciation', label: 'Appréciation', render: (row) => row.appreciation ?? '—' },
    {
      key: 'flags',
      label: 'Mentions',
      render: (row) =>
        row.flags.length === 0 ? '—' : row.flags.map((flag) => FLAG_LABELS[flag] ?? flag).join(', '),
    },
  ];

  return (
    <>
      <PageHeader title="Résultats" subtitle="Moyennes, rangs et statistiques calculés par le moteur unique." />
      {classes.length === 0 || classCourses.length === 0 || yearPeriods.length === 0 ? (
        <EmptyState
          title="Aucun résultat à afficher"
          description="Configurez une classe, un cours et une période."
          actionLabel="Configurer une classe et un cours"
          onAction={() => navigate('/classes')}
        />
      ) : (
        <>
          <Card>
            <div className="grid gap-3 sm:grid-cols-3">
              <Select name="class_id" label="Classe" value={classId} onChange={(e) => select({ classId: e.target.value, courseId: null })}
                options={classes.map((c) => ({ value: c.id, label: c.name }))} />
              <Select name="course_id" label="Cours" value={courseId ?? ''} onChange={(e) => select({ courseId: e.target.value })}
                options={classCourses.map((c) => ({
                  value: c.id,
                  label: subjects.find((s) => s.id === c.subject_id)?.name ?? 'Matière',
                }))} />
              <Select name="period_id" label="Période" value={periodId ?? ''} onChange={(e) => select({ periodId: e.target.value })}
                options={yearPeriods.map((p) => ({ value: p.id, label: `Période ${p.order}` }))} />
            </div>
          </Card>

          {sheet && (
            <div className="mt-6 space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard label="Effectif" value={sheet.statistics.effectif} />
                <StatCard label="Évalués" value={sheet.statistics.evalues} hint={`${sheet.statistics.non_classes} non classé(s)`} />
                <StatCard label="Moyenne de classe" value={formatScore(sheet.statistics.class_average)} />
                <StatCard label="≥ 10" value={`${sheet.statistics.count_ge_10} (${formatScore(sheet.statistics.rate_ge_10)} %)`} />
              </div>

              <DataTable columns={columns} rows={sheet.rows} rowKey={(row) => row.student_id} emptyLabel="Aucun élève dans cette classe." />

              <Card title="Statistiques">
                <div className="flex flex-wrap gap-2">
                  <span className="badge badge-neutral">Plus forte {formatScore(sheet.statistics.highest)}</span>
                  <span className="badge badge-neutral">Plus faible {formatScore(sheet.statistics.lowest)}</span>
                  {sheet.statistics.brackets.map((bracket) => (
                    <span key={bracket.label} className="badge border-base-300 bg-base-200">
                      {bracket.label} : {bracket.count}
                    </span>
                  ))}
                </div>
                {Object.keys(sheet.statistics.by_sex).length > 0 && (
                  <ul className="mt-4 space-y-1 text-sm">
                    {Object.entries(sheet.statistics.by_sex).map(([sex, stats]) => (
                      <li key={sex}>
                        Sexe {sex} : {stats.evalues} évalué(s), moyenne {formatScore(stats.average)}
                      </li>
                    ))}
                  </ul>
                )}
                {sheet.diagnostics.length > 0 && (
                  <p className="mt-4 text-sm text-warning" role="status">
                    {sheet.diagnostics.length} anomalie(s) de saisie signalée(s) dans les notes.
                  </p>
                )}
              </Card>
            </div>
          )}
        </>
      )}
    </>
  );
}
