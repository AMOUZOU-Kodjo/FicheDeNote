import { describe, expect, it } from 'vitest';
import { GRADE_STATUSES } from '../constants.js';
import { computePeriodSheet } from '../results.js';
import { COURSE, PERIOD, makeAssessment, makeGrade, makeStudent } from './fixtures.js';

describe('computeStatistics', () => {
  it('calcule effectif, évalués, non classés, moyenne, extrêmes, taux ≥10, tranches et détail par sexe', () => {
    const students = [
      makeStudent('s1', 'Aka', 'A', { sex: 'M' }),
      makeStudent('s2', 'Bedi', 'B', { sex: 'F' }),
      makeStudent('s3', 'Cissé', 'C', { sex: 'F' }),
      makeStudent('s4', 'Doe', 'D', { sex: 'M' }),
    ];
    const assessments = [
      makeAssessment('i1', 'interrogation'),
      makeAssessment('d1', 'devoir'),
      makeAssessment('c1', 'composition'),
    ];
    const grades = [
      makeGrade('i1', 's1', 16), makeGrade('d1', 's1', 16), makeGrade('c1', 's1', 16),
      makeGrade('i1', 's2', 12), makeGrade('d1', 's2', 12), makeGrade('c1', 's2', 12),
      makeGrade('i1', 's3', 8), makeGrade('d1', 's3', 8), makeGrade('c1', 's3', 8),
      makeGrade('i1', 's4', 14), makeGrade('d1', 's4', 14),
      makeGrade('c1', 's4', null, GRADE_STATUSES.ABSENT_JUSTIFIED),
    ];

    const { statistics } = computePeriodSheet({
      course: COURSE,
      period: PERIOD,
      students,
      assessments,
      grades,
    });

    expect(statistics.effectif).toBe(4);
    expect(statistics.evalues).toBe(3);
    expect(statistics.non_classes).toBe(1);
    expect(statistics.class_average).toBe(12);
    expect(statistics.highest).toBe(16);
    expect(statistics.lowest).toBe(8);
    expect(statistics.count_ge_10).toBe(2);
    expect(statistics.rate_ge_10).toBe(66.67);
    expect(statistics.brackets.map(({ label, count }) => [label, count])).toEqual([
      ['[0;5[', 0],
      ['[5;10[', 1],
      ['[10;12[', 0],
      ['[12;14[', 1],
      ['[14;16[', 0],
      ['[16;20]', 1],
    ]);
    expect(statistics.by_sex).toEqual({
      M: { effectif: 2, evalues: 1, non_classes: 1, average: 16 },
      F: { effectif: 2, evalues: 2, non_classes: 0, average: 10 },
    });
  });

  it('renvoie des statistiques vides pour une classe sans élève', () => {
    const { statistics } = computePeriodSheet({
      course: COURSE,
      period: PERIOD,
      students: [],
      assessments: [],
      grades: [],
    });
    expect(statistics.effectif).toBe(0);
    expect(statistics.class_average).toBeNull();
    expect(statistics.rate_ge_10).toBeNull();
    expect(statistics.brackets.every(({ count }) => count === 0)).toBe(true);
  });
});
