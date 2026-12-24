export const GRADE_STATUS_LABELS = Object.freeze({
  present: 'Présent',
  absent_justified: 'Absence justifiée',
  absent_unjustified: 'Absence non justifiée',
  exempt: 'Dispense',
});

export const ASSESSMENT_TYPE_LABELS = Object.freeze({
  interrogation: 'Interrogation',
  devoir: 'Devoir',
  composition: 'Composition',
});

export const ASSESSMENT_TYPE_SHORT = Object.freeze({
  interrogation: 'I',
  devoir: 'D',
  composition: 'Compo',
});

export const SEX_LABELS = Object.freeze({
  M: 'Masculin',
  F: 'Féminin',
});

export const PERIOD_STATUS_LABELS = Object.freeze({
  open: 'Ouverte',
  closed: 'Clôturée',
});

export const FLAG_LABELS = Object.freeze({
  provisoire: 'Provisoire',
  incomplete: 'Incomplète',
  non_classe: 'Non classé',
});

export const formatScore = (value) => {
  if (value === null || value === undefined) return '—';
  return Number(value).toFixed(2).replace('.', ',');
};

export const formatRank = (rank, mention) => {
  if (rank === null || rank === undefined) return 'Non classé';
  const suffix = rank === 1 ? 'er' : 'e';
  return `${rank}${suffix}${mention ? ` ${mention}` : ''}`;
};
