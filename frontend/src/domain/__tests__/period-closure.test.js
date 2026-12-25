import { describe, expect, it } from 'vitest';
import { buildPeriodSnapshot, computePeriodSheet, isPeriodClosed, resolvePeriodSheet } from '../index.js';

const course = { id: 'c1', class_id: 'cl1', subject_id: 's1', coefficient: 4, formula: 'default' };
const period = { id: 'p1', year_id: 'y1', order: 1, weight: 1, status: 'open' };
const student = { id: 'st1', class_id: 'cl1', last_name: 'A', first_names: 'B', sex: 'M' };
const assessments = [
  { id: 'i1', course_id: 'c1', period_id: 'p1', type: 'interrogation', label: 'I1', max_score: 20 },
  { id: 'i2', course_id: 'c1', period_id: 'p1', type: 'interrogation', label: 'I2', max_score: 20 },
  { id: 'd1', course_id: 'c1', period_id: 'p1', type: 'devoir', label: 'D1', max_score: 20 },
  { id: 'c', course_id: 'c1', period_id: 'p1', type: 'composition', label: 'Compo', max_score: 20 },
];
const grades = [
  { assessment_id: 'i1', student_id: 'st1', value: 14, status: 'present' },
  { assessment_id: 'i2', student_id: 'st1', value: 16, status: 'present' },
  { assessment_id: 'd1', student_id: 'st1', value: 13, status: 'present' },
  { assessment_id: 'c', student_id: 'st1', value: 15, status: 'present' },
];

describe('clôture de période (snapshot)', () => {
  it('fige les résultats d’une période clôturée', () => {
    const snapshot = buildPeriodSnapshot({
      period,
      template: { columns: ['rank', 'name', 'moyenne'] },
      courses: [course],
      classes: [{ id: 'cl1', name: '6e A' }],
      subjects: [{ id: 's1', name: 'Maths' }],
      students: [student],
      assessments,
      grades,
    });
    const closedPeriod = { ...period, status: 'closed', closed_at: snapshot.closed_at, snapshot };

    const liveAfterChange = computePeriodSheet({
      course,
      period: closedPeriod,
      students: [student],
      assessments,
      grades: grades.map((g) => (g.assessment_id === 'c' ? { ...g, value: 0 } : g)),
    });
    const resolved = resolvePeriodSheet({ period: closedPeriod, courseId: 'c1', liveSheet: liveAfterChange });

    expect(isPeriodClosed(closedPeriod)).toBe(true);
    expect(resolved.source).toBe('snapshot');
    expect(resolved.sheet.rows[0].moyenne).toBe(14.5);
    expect(resolved.sheet.rows[0].total).toBe(58);
    expect(liveAfterChange.rows[0].moyenne).toBe(7); // le calcul live changerait, mais le snapshot prime
  });
});
