import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXPORT_THEME } from '../exports/theme.js';

const ROOT = resolve(import.meta.dirname, '../..');
const css = readFileSync(resolve(ROOT, 'src/styles/theme.css'), 'utf8');

function token(name) {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9A-Fa-f]{6})`));
  expect(match, `jeton --color-${name} absent`).not.toBeNull();
  return match[1].toUpperCase();
}

function rgb(hex) {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
}

function mix(fg, bg, alpha) {
  return [0, 1, 2].map((i) => fg[i] * alpha + bg[i] * (1 - alpha));
}

function luminance(color) {
  const [r, g, b] = color.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe('contraste WCAG AA des jetons du thème carnet', () => {
  const backgrounds = {
    'base-100': token('base-100'),
    'base-200': token('base-200'),
    'base-300': token('base-300'),
  };

  it('garde les jetons du thème CSS et les couleurs d’export synchronisés', () => {
    expect(EXPORT_THEME.primary).toBe(token('primary'));
    expect(EXPORT_THEME.success).toBe(token('success'));
    expect(EXPORT_THEME.warning).toBe(token('warning'));
    expect(EXPORT_THEME.error).toBe(token('error'));
    expect(EXPORT_THEME.baseContent).toBe(token('base-content'));
  });

  it('atteint 4,5:1 pour le texte courant sur tous les fonds de base', () => {
    const foregrounds = {
      'base-content/70': [token('base-content'), 0.7],
      'base-content/80': [token('base-content'), 0.8],
      primary: [token('primary'), 1],
      info: [token('info'), 1],
      success: [token('success'), 1],
      warning: [token('warning'), 1],
      error: [token('error'), 1],
    };
    for (const [bgName, bgHex] of Object.entries(backgrounds)) {
      for (const [fgName, [fgHex, alpha]] of Object.entries(foregrounds)) {
        const ratio = contrast(mix(rgb(fgHex), rgb(bgHex), alpha), rgb(bgHex));
        expect(ratio, `${fgName} sur ${bgName} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('atteint 4,5:1 pour les textes sur les fonds colorés et pastilles', () => {
    expect(contrast(rgb(token('primary-content')), rgb(token('primary')))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(rgb(token('neutral-content')), rgb(token('neutral')))).toBeGreaterThanOrEqual(4.5);
    // text-success / text-warning sur bg-warning/10 et bg-base-300
    expect(contrast(rgb(token('warning')), mix(rgb(token('warning')), rgb(backgrounds['base-100']), 0.1)))
      .toBeGreaterThanOrEqual(4.5);
  });

  it('n’utilise aucune opacité de texte inférieure à 70 % ni text-error atténué', () => {
    const srcDir = resolve(ROOT, 'src');
    const jsxFiles = [];
    const walk = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path);
        else if (path.endsWith('.jsx')) jsxFiles.push(path);
      }
    };
    walk(srcDir);
    expect(jsxFiles.length).toBeGreaterThan(20);
    for (const file of jsxFiles) {
      const source = readFileSync(file, 'utf8');
      expect(source, `${file} contient un texte trop transparent`).not.toMatch(/text-base-content\/(30|40|50|60)\b/);
      expect(source, `${file} contient un texte d’erreur atténué`).not.toMatch(/text-error\/(60|70)\b/);
    }
  });

  it('ne souligne aucun lien et conserve un survol discret', () => {
    expect(css).toMatch(/a,\s*a:hover,\s*\.link,\s*\.link:hover\s*\{\s*text-decoration-line:\s*none;/);
    expect(css).toContain('.link:hover');
    expect(css).toContain('background-color: color-mix(');
  });
});
