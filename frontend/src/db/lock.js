/** Verrou async par base locale : sérialise écritures et synchronisation sur un même profil. */
const queues = new Map();

export function withLock(key, fn) {
  const previous = queues.get(key) ?? Promise.resolve();
  const run = previous.then(fn, fn);
  const next = run.then(() => {}, () => {});
  queues.set(key, next);
  next.finally(() => {
    if (queues.get(key) === next) queues.delete(key);
  });
  return run;
}
