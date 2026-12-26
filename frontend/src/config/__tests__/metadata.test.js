import { describe, expect, it } from 'vitest';
import { PAGE_METADATA, getPageMetadata } from '../metadata.js';

describe('métadonnées par page', () => {
  it('donne à chaque route un titre unique de moins de 60 caractères et une description de moins de 155', () => {
    const entries = Object.entries(PAGE_METADATA);
    expect(entries.length).toBe(10);
    const titles = entries.map(([, meta]) => meta.title);
    const descriptions = entries.map(([, meta]) => meta.description);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);

    for (const [path, { title, description }] of entries) {
      expect(title.length, `titre trop long pour ${path}`).toBeLessThan(60);
      expect(description.length, `description trop longue pour ${path}`).toBeLessThan(155);
      expect(title).toContain('Carnet de notes');
      expect(description.length).toBeGreaterThan(40);
    }
  });

  it('retombe sur les métadonnées du tableau de bord pour une route inconnue', () => {
    expect(getPageMetadata('/inconnue')).toBe(PAGE_METADATA['/tableau-de-bord']);
    expect(getPageMetadata('/grades').title).toBe('Saisie des notes | Carnet de notes');
  });
});
