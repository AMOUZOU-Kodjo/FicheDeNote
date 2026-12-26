import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PAGE_METADATA, SOCIAL_IMAGE_URL } from '../config/metadata.js';

const ROOT = resolve(import.meta.dirname, '../..');
const readPublic = (file) => readFileSync(resolve(ROOT, 'public', file), 'utf8');
const readBuffer = (file) => readFileSync(resolve(ROOT, 'public', file));

function pngSize(buffer) {
  expect(buffer.subarray(1, 4).toString('ascii')).toBe('PNG');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

describe('balises sociales et favicons', () => {
  const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');

  it('déclare une image d’aperçu 1200 x 630 avec titre et description Open Graph et Twitter Card', () => {
    expect(html).toContain(`<meta property="og:image" content="${SOCIAL_IMAGE_URL}" />`);
    expect(html).toContain('<meta property="og:image:width" content="1200" />');
    expect(html).toContain('<meta property="og:image:height" content="630" />');
    expect(html).toContain('<meta property="og:image:alt"');
    expect(html).toContain('<meta property="og:title" content="Carnet de notes hors ligne pour enseignants" />');
    expect(html).toContain('<meta property="og:description"');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).toContain(`<meta name="twitter:image" content="${SOCIAL_IMAGE_URL}" />`);
    expect(html).toContain('<meta name="twitter:title"');
    expect(html).toContain('<meta name="twitter:description"');
    expect(pngSize(readBuffer('og-image.png'))).toEqual({ width: 1200, height: 630 });
  });

  it('fournit les formats de favicon pour navigateurs, iPhone et Android', () => {
    expect(html).toContain('<link rel="icon" href="/favicon.ico" sizes="any" />');
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/icons/icon.svg" />');
    expect(html).toContain('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />');
    expect(pngSize(readBuffer('apple-touch-icon.png'))).toEqual({ width: 180, height: 180 });
    expect(pngSize(readBuffer('favicon-16x16.png'))).toEqual({ width: 16, height: 16 });
    expect(pngSize(readBuffer('favicon-32x32.png'))).toEqual({ width: 32, height: 32 });
    expect(pngSize(readBuffer('icons/icon-192.png'))).toEqual({ width: 192, height: 192 });
    expect(pngSize(readBuffer('icons/icon-512.png'))).toEqual({ width: 512, height: 512 });
    expect(pngSize(readBuffer('icons/icon-maskable-512.png'))).toEqual({ width: 512, height: 512 });
    const ico = readBuffer('favicon.ico');
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBeGreaterThanOrEqual(3);
  });
});

describe('sitemap et robots.txt', () => {
  const sitemap = readPublic('sitemap.xml');
  const robots = readPublic('robots.txt');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  it('liste exactement les dix pages publiques en HTTPS', () => {
    expect(locs).toEqual(Object.keys(PAGE_METADATA).map((path) => `https://mesnotes.pages.dev${path}`));
    expect((sitemap.match(/<url>/g) ?? []).length).toBe(10);
  });

  it('autorise l’indexation de toutes les pages et indique l’adresse du sitemap', () => {
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain('Allow: /');
    expect(robots).not.toMatch(/^Disallow:/m);
    expect(robots).toContain('Sitemap: https://mesnotes.pages.dev/sitemap.xml');
    const headers = readPublic('_headers');
    expect(headers).not.toContain('X-Robots-Tag');
  });
});
