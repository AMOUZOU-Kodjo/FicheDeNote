// Règles de calcul : voir SKILL.md §6 et docs/DECISIONS.md.

export const GRADE_STATUSES = Object.freeze({
  PRESENT: 'present',
  ABSENT_JUSTIFIED: 'absent_justified',
  ABSENT_UNJUSTIFIED: 'absent_unjustified',
  EXEMPT: 'exempt',
});

export const EXCLUDED_STATUSES = Object.freeze([
  GRADE_STATUSES.ABSENT_JUSTIFIED,
  GRADE_STATUSES.EXEMPT,
]);

export const ASSESSMENT_TYPES = Object.freeze({
  INTERROGATION: 'interrogation',
  DEVOIR: 'devoir',
  COMPOSITION: 'composition',
});

export const DEFAULT_FORMULA = 'default';
export const DEFAULT_PERIOD_WEIGHT = 1;
export const DEFAULT_COEFFICIENT = 1;
export const REFERENCE_SCALE = 20;
export const DECIMAL_PLACES = 2;

export const APPRECIATION_THRESHOLDS = Object.freeze([
  { min: 16, label: 'Très bien' },
  { min: 14, label: 'Bien' },
  { min: 12, label: 'Assez bien' },
  { min: 10, label: 'Passable' },
  { min: 8, label: 'Insuffisant' },
  { min: -Infinity, label: 'Faible' },
]);

export const BRACKETS = Object.freeze([
  { label: '[0;5[', min: 0, max: 5, maxInclusive: false },
  { label: '[5;10[', min: 5, max: 10, maxInclusive: false },
  { label: '[10;12[', min: 10, max: 12, maxInclusive: false },
  { label: '[12;14[', min: 12, max: 14, maxInclusive: false },
  { label: '[14;16[', min: 14, max: 16, maxInclusive: false },
  { label: '[16;20]', min: 16, max: 20, maxInclusive: true },
]);
