import { EXCLUDED_STATUSES, GRADE_STATUSES, REFERENCE_SCALE } from './constants.js';
import { Decimal, parseGradeValue, toDecimal } from './decimal.js';

/**
 * Résout une note brute selon son statut et le barème de l'évaluation.
 * `raw` et `scaled` sont des Decimal (précision conservée jusqu'à la moyenne finale).
 * Fonction interne au moteur : ne pas l'utiliser directement dans les écrans.
 */
export function resolveGrade(grade, assessment) {
  const maxScore = toDecimal(assessment?.max_score);
  if (maxScore === null || maxScore.lte(0)) {
    throw new Error(`Invalid max_score for assessment ${assessment?.id ?? '(unknown)'}`);
  }

  const status = grade?.status ?? GRADE_STATUSES.PRESENT;
  if (!Object.values(GRADE_STATUSES).includes(status)) {
    throw new Error(`Unknown grade status: ${status}`);
  }

  const base = {
    assessment_id: assessment.id,
    student_id: grade?.student_id ?? null,
    status,
    raw: null,
    scaled: null,
    excluded: true,
    reason: null,
    empty_cell: false,
    invalid_value: false,
    out_of_range: false,
  };

  if (EXCLUDED_STATUSES.includes(status)) {
    return { ...base, reason: status };
  }

  if (status === GRADE_STATUSES.ABSENT_UNJUSTIFIED) {
    return {
      ...base,
      raw: new Decimal(0),
      scaled: new Decimal(0),
      excluded: false,
      reason: status,
    };
  }

  const parsed = parseGradeValue(grade?.value);
  if (parsed.empty) {
    return { ...base, reason: 'empty', empty_cell: true };
  }
  if (parsed.invalid) {
    return { ...base, reason: 'invalid', invalid_value: true };
  }

  const raw = parsed.value;
  return {
    ...base,
    raw,
    scaled: raw.div(maxScore).mul(REFERENCE_SCALE),
    excluded: false,
    reason: null,
    out_of_range: raw.lt(0) || raw.gt(maxScore),
  };
}

/** Ramène une note sur 20, sans statut particulier. */
export function scaleTo20(value, maxScore) {
  const max = toDecimal(maxScore);
  const raw = toDecimal(value);
  if (max === null || max.lte(0)) {
    throw new Error(`Invalid max_score: ${maxScore}`);
  }
  if (raw === null) return null;
  return Number(raw.div(max).mul(REFERENCE_SCALE).toString());
}
