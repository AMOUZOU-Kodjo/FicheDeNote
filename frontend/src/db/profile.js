import { newId } from './uuid.js';

const PROFILE_KEY = 'carnet-notes:local-profile';
const fallback = new Map();

function storage() {
  return globalThis.localStorage ?? {
    getItem: (key) => (fallback.has(key) ? fallback.get(key) : null),
    setItem: (key, value) => fallback.set(key, value),
    removeItem: (key) => fallback.delete(key),
  };
}

/** Profil local sans compte (M2 à M3) : une base Dexie par id d'enseignant. */
export function ensureLocalProfile() {
  const store = storage();
  const raw = store.getItem(PROFILE_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // Profil corrompu : on repart sur un profil local vierge.
    }
  }
  const profile = { id: newId(), name: '', establishment: '', lastSaisie: null, accountBound: false };
  store.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function saveLocalProfile(profile) {
  storage().setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function bindLocalProfileToAccount(teacher) {
  const profile = ensureLocalProfile();
  const next = {
    ...profile,
    id: teacher.id,
    name: profile.name || teacher.name || '',
    email: teacher.email,
    accountBound: true,
  };
  saveLocalProfile(next);
  return next;
}
