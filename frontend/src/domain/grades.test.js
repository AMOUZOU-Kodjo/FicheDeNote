import { describe, expect, it } from 'vitest';
import { GRADE_STATUSES } from './constants.js';
import { resolveGrade, scaleTo20 } from './grades.js';
import { makeAssessment, makeGrade } from './__tests__/fixtures.js';

describe('resolveGrade', () => {
  const assessment = makeAssessment('a1', 'interrogation', { max_score: 20 });

  it('ramène la note sur 20 selon le barème', () => {
    const result = resolveGrade(makeGrade('a1', 's1', 14), assessment);
    expect(result.excluded).toBe(false);
    expect(result.scaled.toString()).toBe('14');
    expect(result.out_of_range).toBe(false);

    const on10 = resolveGrade(makeGrade('a1', 's1', '7,5'), makeAssessment('a2', 'devoir', { max_score: 10 }));
    expect(on10.scaled.toString()).toBe('15');
  });

  it('compte une absence non justifiée pour 0', () => {
    const result = resolveGrade(
      makeGrade('a1', 's1', null, GRADE_STATUSES.ABSENT_UNJUSTIFIED),
      assessment,
    );
    expect(result.excluded).toBe(false);
    expect(result.scaled.toString()).toBe('0');
    expect(result.reason).toBe(GRADE_STATUSES.ABSENT_UNJUSTIFIED);
  });

  it('exclut une absence justifiée et une dispense', () => {
    for (const status of [GRADE_STATUSES.ABSENT_JUSTIFIED, GRADE_STATUSES.EXEMPT]) {
      const result = resolveGrade(makeGrade('a1', 's1', 18, status), assessment);
      expect(result.excluded).toBe(true);
      expect(result.scaled).toBeNull();
      expect(result.reason).toBe(status);
    }
  });

  it('signale une case vide et une valeur non numérique', () => {
    const empty = resolveGrade(makeGrade('a1', 's1', ''), assessment);
    expect(empty.excluded).toBe(true);
    expect(empty.empty_cell).toBe(true);
    expect(empty.reason).toBe('empty');

    const invalid = resolveGrade(makeGrade('a1', 's1', 'abs'), assessment);
    expect(invalid.excluded).toBe(true);
    expect(invalid.invalid_value).toBe(true);
  });

  it('signale une note hors barème sans l’exclure', () => {
    const above = resolveGrade(makeGrade('a1', 's1', 21), assessment);
    expect(above.excluded).toBe(false);
    expect(above.out_of_range).toBe(true);

    const below = resolveGrade(makeGrade('a1', 's1', -1), assessment);
    expect(below.out_of_range).toBe(true);
  });

  it('rejette un barème ou un statut invalide', () => {
    expect(() => resolveGrade(makeGrade('a1', 's1', 10), makeAssessment('a2', 'devoir', { max_score: 0 })))
      .toThrow(/max_score/);
    expect(() => resolveGrade(makeGrade('a1', 's1', 10, 'unknown'), assessment))
      .toThrow(/Unknown grade status/);
  });
});

describe('scaleTo20', () => {
  it('effectue la conversion', () => {
    expect(scaleTo20(15, 20)).toBe(15);
    expect(scaleTo20(12, 30)).toBe(8);
    expect(scaleTo20(null, 20)).toBeNull();
  });
});
