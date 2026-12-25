import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONSENT_DURATION_MS,
  CONSENT_STORAGE_KEY,
  hasOptionalConsent,
  readConsent,
  runIfConsented,
  saveConsent,
} from '../consent.js';

function storage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  };
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { value: storage(), configurable: true });
});

describe('consentement aux traceurs non essentiels', () => {
  it('ne donne aucun accord par défaut et ne charge rien avant le choix', () => {
    const load = vi.fn(() => 'tracker');
    expect(readConsent()).toBeNull();
    expect(hasOptionalConsent()).toBe(false);
    expect(runIfConsented(load)).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it('autorise uniquement après un accord explicite, et bloque après un refus', () => {
    const load = vi.fn(() => 'tracker');
    saveConsent('refused');
    expect(hasOptionalConsent()).toBe(false);
    expect(runIfConsented(load)).toBeNull();

    saveConsent('accepted');
    expect(hasOptionalConsent()).toBe(true);
    expect(runIfConsented(load)).toBe('tracker');

    // Changement d'avis : retrait de l'accord aussi simple que son octroi.
    saveConsent('refused');
    expect(runIfConsented(load)).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('demande un nouveau choix après 6 mois ou si la version du consentement change', () => {
    const now = Date.parse('2026-12-25T12:00:00.000Z');
    saveConsent('accepted', now);
    expect(readConsent(now + CONSENT_DURATION_MS - 1)?.choice).toBe('accepted');
    expect(readConsent(now + CONSENT_DURATION_MS + 1)).toBeNull();

    saveConsent('accepted', now);
    const stored = JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY));
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ ...stored, version: 99 }));
    expect(readConsent(now)).toBeNull();
  });

  it('rejette une valeur invalide', () => {
    expect(() => saveConsent('implicit')).toThrow('invalid_consent_choice');
  });

  it('ne charge aucun script ou traceur externe dans index.html', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).not.toMatch(/<script[^>]+src=["']https?:\/\//i);
    expect(html).not.toMatch(/gtag|analytics|tagmanager|plausible|matomo/i);
    expect(html).toMatch(/<script type="module" src="\/src\/main\.jsx"><\/script>/);
  });
});
