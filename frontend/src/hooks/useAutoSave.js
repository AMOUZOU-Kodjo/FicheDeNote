import { useCallback, useEffect, useRef } from 'react';

/** Enregistre après une courte inactivité, sans bloquer la saisie. */
export function useAutoSave(save, delay = 400) {
  const timer = useRef(null);
  const latest = useRef(save);
  latest.current = save;

  const schedule = useCallback(
    (...args) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        latest.current(...args);
      }, delay);
    },
    [delay],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return schedule;
}
