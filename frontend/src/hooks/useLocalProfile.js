import { useCallback, useState } from 'react';
import { ensureLocalProfile, saveLocalProfile } from '../db/profile.js';

export function useLocalProfile() {
  const [profile, setProfile] = useState(ensureLocalProfile);
  const update = useCallback((patch) => {
    const next = { ...ensureLocalProfile(), ...patch };
    saveLocalProfile(next);
    setProfile(next);
    return next;
  }, []);
  return [profile, update];
}
