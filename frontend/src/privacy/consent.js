/**
 * Consentement aux cookies/traceurs non essentiels (CNIL).
 *
 * Aujourd'hui l'application n'utilise aucun traceur non essentiel : seuls le cookie
 * de session HttpOnly, IndexedDB et localStorage (profil, session, préférences,
 * consentement) sont nécessaires au fonctionnement et exemptés de consentement.
 * Tout futur traceur optionnel DOIT passer par `runIfConsented()` : rien n'est
 * chargé avant l'accord explicite de l'utilisateur, et le refus ne bloque aucune
 * fonctionnalité.
 */

export const CONSENT_STORAGE_KEY = 'carnet-notes:cookie-consent';
export const CONSENT_VERSION = 1;
export const CONSENT_DURATION_MS = 6 * 30 * 24 * 60 * 60 * 1000; // Renouvellement recommandé par la CNIL après 6 mois.
export const CONSENT_CHANGED_EVENT = 'carnet-notes:cookie-consent-changed';
export const OPEN_CONSENT_EVENT = 'carnet-notes:open-cookie-consent';

function storage() {
  return globalThis.localStorage;
}

export function readConsent(now = Date.now()) {
  let raw;
  try {
    raw = storage()?.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.version !== CONSENT_VERSION) return null;
    if (!['accepted', 'refused'].includes(parsed.choice)) return null;
    const updatedAt = Date.parse(parsed.updated_at);
    if (!Number.isFinite(updatedAt) || now - updatedAt > CONSENT_DURATION_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveConsent(choice, now = Date.now()) {
  if (!['accepted', 'refused'].includes(choice)) throw new Error(`invalid_consent_choice:${choice}`);
  const record = {
    choice,
    version: CONSENT_VERSION,
    updated_at: new Date(now).toISOString(),
  };
  try {
    storage()?.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Stockage indisponible : le choix reste valable pour cette session seulement.
  }
  try {
    globalThis.dispatchEvent?.(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: record }));
  } catch {
    // Environnement sans CustomEvent (tests Node) : sans effet.
  }
  return record;
}

export function hasOptionalConsent() {
  return readConsent()?.choice === 'accepted';
}

/** Point d'entrée unique pour tout script ou traceur non essentiel. */
export function runIfConsented(load) {
  return hasOptionalConsent() ? load() : null;
}
