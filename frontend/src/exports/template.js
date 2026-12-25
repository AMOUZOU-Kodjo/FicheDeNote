/** Modèle de document personnalisable par réglages, sans éditeur libre (§8). */

export const TEMPLATE_COLUMNS = Object.freeze([
  { key: 'rank', label: 'Rang', numeric: false },
  { key: 'name', label: 'Élève', numeric: false },
  { key: 'mc', label: 'MC', numeric: true },
  { key: 'moyenne', label: 'Moyenne', numeric: true },
  { key: 'total', label: 'Total', numeric: true },
  { key: 'appreciation', label: 'Appréciation', numeric: false },
  { key: 'flags', label: 'Mentions', numeric: false },
]);

export const TEMPLATE_COLUMN_KEYS = Object.freeze(TEMPLATE_COLUMNS.map((column) => column.key));

/** Nom neutre imprimé tant que l'enseignant n'a pas renseigné son établissement. */
export const FALLBACK_SCHOOL_NAME = 'Établissement scolaire';

export const DEFAULT_SIGNATURES = Object.freeze([
  'Le professeur',
  'Le chef d’établissement',
  'Le directeur des études',
]);

export const DEFAULT_TEMPLATE = Object.freeze({
  header: Object.freeze({
    school: '',
    motto: 'Travail · Discipline · Réussite',
    mentions: 'Mentions : TB · B · AB · P',
    logo: null,
  }),
  columns: Object.freeze(Object.fromEntries(TEMPLATE_COLUMNS.map((column) => [column.key, column.label]))),
  visible_columns: Object.freeze([...TEMPLATE_COLUMN_KEYS]),
  show_assessments: true,
  show_statistics: true,
  signatures: Object.freeze(DEFAULT_SIGNATURES.slice(0, 2)),
});

const LOGO_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

function assertKeys(value, allowed, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Invalid ${label}: expected object`);
  }
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) throw new Error(`Unknown ${label} field: ${key}`);
  }
}

function shortString(value, label, max = 120) {
  if (typeof value !== 'string' || value.length > max) {
    throw new Error(`Invalid ${label}: expected string of at most ${max} characters`);
  }
  return value;
}

export function normalizeTemplate(input = {}) {
  assertKeys(input, ['header', 'columns', 'visible_columns', 'show_assessments', 'show_statistics', 'signatures'], 'template');
  const rawHeader = input.header ?? {};
  assertKeys(rawHeader, ['school', 'motto', 'mentions', 'logo'], 'header');
  const logo = rawHeader.logo ?? null;
  if (logo !== null && (typeof logo !== 'string' || logo.length > 1_400_000 || !LOGO_PATTERN.test(logo))) {
    throw new Error('Invalid header logo: expected a small base64 PNG, JPEG or WebP data URL');
  }
  const header = {
    school: shortString(rawHeader.school ?? '', 'header.school', 160),
    motto: shortString(rawHeader.motto ?? DEFAULT_TEMPLATE.header.motto, 'header.motto', 160),
    mentions: shortString(rawHeader.mentions ?? DEFAULT_TEMPLATE.header.mentions, 'header.mentions', 240),
    logo,
  };

  const rawColumns = input.columns ?? {};
  assertKeys(rawColumns, [...TEMPLATE_COLUMN_KEYS], 'columns');
  const columns = Object.fromEntries(
    TEMPLATE_COLUMN_KEYS.map((key) => [
      key,
      shortString(rawColumns[key] ?? DEFAULT_TEMPLATE.columns[key], `columns.${key}`, 40),
    ]),
  );

  const rawVisible = input.visible_columns ?? DEFAULT_TEMPLATE.visible_columns;
  if (!Array.isArray(rawVisible) || rawVisible.length === 0 || rawVisible.length > TEMPLATE_COLUMN_KEYS.length) {
    throw new Error('Invalid visible_columns');
  }
  if (new Set(rawVisible).size !== rawVisible.length || rawVisible.some((key) => !TEMPLATE_COLUMN_KEYS.includes(key))) {
    throw new Error('Invalid visible_columns: unknown or duplicate column');
  }
  const visible_columns = TEMPLATE_COLUMN_KEYS.filter((key) => rawVisible.includes(key));

  if (typeof (input.show_assessments ?? true) !== 'boolean') {
    throw new Error('Invalid show_assessments: expected boolean');
  }
  const show_assessments = input.show_assessments ?? true;

  if (typeof (input.show_statistics ?? true) !== 'boolean') {
    throw new Error('Invalid show_statistics: expected boolean');
  }
  const show_statistics = input.show_statistics ?? true;

  const rawSignatures = input.signatures ?? DEFAULT_TEMPLATE.signatures;
  if (!Array.isArray(rawSignatures) || rawSignatures.length > 3) {
    throw new Error('Invalid signatures: expected at most 3 strings');
  }
  const signatures = rawSignatures.map((entry, index) => shortString(
    entry || DEFAULT_SIGNATURES[index] || DEFAULT_SIGNATURES[2],
    'signature',
    80,
  ));

  return { header, columns, visible_columns, show_assessments, show_statistics, signatures };
}

export function exportTemplateJson(template) {
  return JSON.stringify(normalizeTemplate(template), null, 2);
}

export function parseTemplateJson(text) {
  if (typeof text !== 'string') throw new Error('Invalid template file: expected text');
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Invalid template file: malformed JSON');
  }
  return normalizeTemplate(parsed);
}

/** Colonnes actives dans l'ordre du modèle. */
export function templateColumns(template = DEFAULT_TEMPLATE) {
  const normalized = normalizeTemplate(template);
  return TEMPLATE_COLUMNS.filter((column) => normalized.visible_columns.includes(column.key)).map((column) => ({
    ...column,
    label: normalized.columns[column.key],
  }));
}
