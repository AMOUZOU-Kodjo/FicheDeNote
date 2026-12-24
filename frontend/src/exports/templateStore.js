import { DEFAULT_TEMPLATE, normalizeTemplate } from './template.js';

export const DEFAULT_TEMPLATE_NAME = 'defaut';

/** Charge le modèle local (un seul modèle nommé « defaut » par base). */
export async function loadTemplate(repos) {
  const rows = await repos.template.listBy('name', DEFAULT_TEMPLATE_NAME);
  const row = rows[0];
  if (!row) return { row: null, template: DEFAULT_TEMPLATE };
  return { row, template: normalizeTemplate(row.settings ?? {}) };
}

/** Enregistre le modèle dans Dexie avec une opération outbox atomique. */
export async function saveTemplate(repos, template) {
  const settings = normalizeTemplate(template);
  const rows = await repos.template.listBy('name', DEFAULT_TEMPLATE_NAME);
  return repos.template.save({
    id: rows[0]?.id,
    name: DEFAULT_TEMPLATE_NAME,
    settings,
  });
}
