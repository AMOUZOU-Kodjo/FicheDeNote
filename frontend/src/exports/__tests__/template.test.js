import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TEMPLATE,
  TEMPLATE_COLUMN_KEYS,
  exportTemplateJson,
  normalizeTemplate,
  parseTemplateJson,
  templateColumns,
} from '../template.js';

describe('modèle de document', () => {
  it('exporte et réimporte un modèle personnalisé', () => {
    const custom = normalizeTemplate({
      header: { school: 'Lycée de Lomé', motto: 'Travail et honneur', mentions: '' },
      columns: { moyenne: 'Moyenne /20' },
      visible_columns: ['name', 'moyenne', 'rank'],
      show_statistics: false,
      signatures: ['Le professeur'],
    });
    const parsed = parseTemplateJson(exportTemplateJson(custom));
    expect(parsed.header.school).toBe('Lycée de Lomé');
    expect(parsed.columns.moyenne).toBe('Moyenne /20');
    expect(parsed.visible_columns).toEqual(['rank', 'name', 'moyenne']);
    expect(parsed.show_statistics).toBe(false);
    expect(parsed.signatures).toEqual(['Le professeur']);
    expect(templateColumns(parsed).map((column) => column.key)).toEqual(['rank', 'name', 'moyenne']);
    expect(templateColumns(parsed).map((column) => column.label)).toEqual(['Rang', 'Élève', 'Moyenne /20']);
  });

  it('rejette les champs inconnus et les colonnes invalides', () => {
    expect(() => parseTemplateJson('{"inconnu":1}')).toThrow('Unknown template field');
    expect(() => parseTemplateJson('{"visible_columns":[]}')).toThrow('Invalid visible_columns');
    expect(() => parseTemplateJson('{"visible_columns":["name","name"]}')).toThrow('duplicate column');
    expect(() => parseTemplateJson('{"visible_columns":["name","fake"]}')).toThrow('unknown or duplicate');
    expect(() => parseTemplateJson('{"header":{"logo":"javascript:alert(1)"}}')).toThrow('Invalid header logo');
    expect(normalizeTemplate({}).visible_columns).toEqual([...TEMPLATE_COLUMN_KEYS]);
    expect(DEFAULT_TEMPLATE.show_statistics).toBe(true);
    expect(normalizeTemplate({}).header.motto).toBe('Travail · Discipline · Réussite');
    expect(normalizeTemplate({}).header.mentions).toBe('Mentions : TB · B · AB · P');
    expect(normalizeTemplate({ signatures: [''] }).signatures).toEqual(['Le professeur']);
  });
});
