import { newId } from './uuid.js';

const MIN_BASE_VERSION = Symbol('minBaseVersion');

function earliestBase(ops) {
  let base = MIN_BASE_VERSION;
  for (const op of ops) {
    const version = op.base_version ?? null;
    if (version === null) return null;
    if (base === MIN_BASE_VERSION || version < base) base = version;
  }
  return base === MIN_BASE_VERSION ? null : base;
}

/**
 * Une seule opération pending par couple (entity, id) : les frappes successives
 * dans une même cellule écrasent l'op précédente au lieu de créer une rafale
 * d'opérations avec la même base_version (qui provoquerait des conflits).
 * À appeler dans une transaction incluant `db.outbox`.
 */
export async function enqueuePendingOp(db, { entity, id, base_version, data, overrideBase = false }) {
  const pending = await db.outbox.where('status').equals('pending')
    .filter((op) => op.entity === entity && (op.entity_id ?? op.id) === id)
    .toArray();
  if (pending.length > 0) await db.outbox.bulkDelete(pending.map((op) => op.op_seq));

  const base = overrideBase ? (base_version ?? null) : earliestBase([...pending, { base_version }]);
  const op = {
    op_id: newId(),
    entity,
    id,
    entity_id: id,
    base_version: base,
    data,
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  await db.outbox.add(op);
  return op;
}

/**
 * Répare un outbox existant contenant plusieurs ops pending pour une même entité
 * (états créés avant la fusion) : garde la base_version la plus ancienne et la
 * dernière valeur locale, sans perte de la saisie en cours.
 */
export async function coalescePendingOutbox(db) {
  const pending = await db.outbox.where('status').equals('pending').sortBy('op_seq');
  // Les anciennes opérations utilisaient `id` et non `entity_id` : normalisation sans perte.
  for (const op of pending) {
    if (op.entity_id !== op.id) {
      await db.outbox.update(op.op_seq, { entity_id: op.id });
      op.entity_id = op.id;
    }
  }
  const groups = new Map();
  for (const op of pending) {
    const key = `${op.entity}:${op.entity_id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(op);
  }
  for (const ops of groups.values()) {
    if (ops.length < 2) continue;
    const last = ops[ops.length - 1];
    await db.transaction('rw', db.outbox, async () => {
      await db.outbox.bulkDelete(ops.slice(0, -1).map((op) => op.op_seq));
      await db.outbox.update(last.op_seq, { base_version: earliestBase(ops) });
    });
  }
}
