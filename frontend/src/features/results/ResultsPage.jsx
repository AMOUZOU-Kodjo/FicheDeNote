import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/Card.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { Select } from '../../components/Select.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { FLAG_LABELS, formatRank, formatScore } from '../../config/labels.js';
import { computePeriodSheet } from '../../domain/index.js';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';

export function ResultsPage() {
  const { schoolYears, periods, classes, subjects, courses, students, assessments, grades } = useLocalData();
  const [profile, updateProfile] = useLocalProfile();
  const navigate = useNavigate();
  const saved = profile.lastSaisie ?? {};

  const classId = classes.some((c) => c.id === saved.classId) ? saved.classId : classes[0]?.id;
  const classGroup = classes.find((c) => c.id === classId);
  const year = schoolYears.find((y) => y.id === classGroup?.year_id);
  const yearPeriods = periods.filter((p) => p.year_id === year?.id).sort((a, b) => a.order - b.order);
  const classCourses = courses.filter((c) => c.class_id === classId);
  const courseId = classCourses.some((c) => c.id === saved.courseId) ? saved.courseId : classCourses[0]?.id;
  const periodId = yearPeriods.some((p) => p.id === saved.periodId) ? saved.periodId : yearPeriods[0]?.id;

  const sheet = useMemo(
    () =>
      courseId && periodId
        ? computePeriodSheet({
            course: classCourses.find((c) => c.id === courseId),
            period: yearPeriods.find((p) => p.id === periodId),
            students: students.filter((s) => s.class_id === classId && s.status !== 'archived'),
            assessments: assessments.filter((a) => a.course_id === courseId && a.period_id === periodId),
            grades,
          })
        : null,
    [courseId, periodId, classId, classCourses, yearPeriods, students, assessments, grades],
  );

  function select(patch) {
    updateProfile({ lastSaisie: { ...saved, ...patch } });
  }

  const columns = [
    { key: 'rank', label: 'Rang', render: (row) => formatRank(row.rank, row.mention) },
    { key: 'name', label: 'Élève', render: (row) => `${row.last_name} ${row.first_names}` },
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
                <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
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
                  <p className="mt-4 text-center text-sm text-warning sm:text-left" role="status">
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
