import { describe, expect, it } from 'vitest';
import { computeAnnualAverage, computeAnnualResults, computePeriodSheet } from '../results.js';
import { COURSE, makeAssessment, makeGrade, makeStudent } from './fixtures.js';

const periods = [
  { id: 'p1', order: 1, weight: 2 },
  { id: 'p2', order: 2, weight: 1 },
  { id: 'p3', order: 3, weight: 1 },
];

describe('computeAnnualAverage', () => {
  it('pondère les moyennes par le poids des périodes', () => {
    const result = computeAnnualAverage({
      periods,
      periodAverages: { p1: 12, p2: 16, p3: 8 },
    });
    expect(result.value).toBe(12); // (12×2 + 16 + 8) / 4
    expect(result.incomplete).toBe(false);
    expect(result.periods_used).toEqual(['p1', 'p2', 'p3']);
    expect(result.periods_missing).toEqual([]);
  });

  it('utilise des poids égaux par défaut', () => {
    const result = computeAnnualAverage({
      periods: [{ id: 'p1' }, { id: 'p2' }],
      periodAverages: { p1: 12, p2: 16 },
    });
    expect(result.value).toBe(14);
  });

  it('calcule sur les périodes disponibles et marque « incomplète »', () => {
    const result = computeAnnualAverage({
      periods,
      periodAverages: { p1: 12, p3: 16 },
    });
    expect(result.value).toBe(13.33); // (12×2 + 16) / 3
    expect(result.incomplete).toBe(true);
    expect(result.periods_used).toEqual(['p1', 'p3']);
    expect(result.periods_missing).toEqual(['p2']);
  });

  it('renvoie null si aucune période n’a de moyenne', () => {
    const result = computeAnnualAverage({ periods, periodAverages: {} });
    expect(result.value).toBeNull();
    expect(result.incomplete).toBe(true);
    expect(result.periods_missing).toEqual(['p1', 'p2', 'p3']);
  });
});

describe('computeAnnualResults', () => {
  it('assemble les périodes, classe et signale les périodes manquantes', () => {
    const students = [makeStudent('s1', 'Aka', 'A'), makeStudent('s2', 'Bedi', 'B')];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('d1', 'devoir'),
      makeAssessment('c1', 'composition'),
    ];
    const buildSheet = (periodId, scores) =>
      computePeriodSheet({
        course: COURSE,
        period: { id: periodId },
        students,
        assessments: assessments.map((assessment) => ({ ...assessment, period_id: periodId })),
        grades: Object.entries(scores).flatMap(([studentId, score]) => [
          makeGrade(`i1`, studentId, score),
          makeGrade(`d1`, studentId, score),
          makeGrade(`c1`, studentId, score),
        ]),
      });

    const sheets = [
      buildSheet('p1', { s1: 12, s2: 14 }),
      buildSheet('p2', { s1: 16, s2: 10 }),
      buildSheet('p3', { s2: 12 }),
    ];

    const annual = computeAnnualResults({ course: COURSE, periods, sheets });
    const byId = Object.fromEntries(annual.rows.map((row) => [row.student_id, row]));

    expect(byId.s2.moyenne).toBe(12.5); // (14×2 + 10 + 12) / 4
    expect(byId.s2.incomplete).toBe(false);
    expect(byId.s2.rank).toBe(2);
    expect(byId.s2.appreciation).toBe('Assez bien');

    expect(byId.s1.moyenne).toBe(13.33); // (12×2 + 16) / 3
    expect(byId.s1.incomplete).toBe(true);
    expect(byId.s1.periods_missing).toEqual(['p3']);
    expect(byId.s1.rank).toBe(1);
    expect(annual.statistics.class_average).toBe(12.92);
  });

  it('rejette une fiche rattachée à une période inconnue', () => {
    expect(() =>
      computeAnnualResults({
        course: COURSE,
        periods,
        sheets: [{ period_id: 'p9', rows: [] }],
      }),
    ).toThrow(/unknown period/);
  });
});
