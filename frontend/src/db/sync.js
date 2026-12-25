import { api, loadSession, saveSession } from '../api/client.js';
import { ENTITY_TABLES } from './database.js';
import { withLock } from './lock.js';
import { coalescePendingOutbox, enqueuePendingOp } from './outbox.js';

const CURSOR_KEY = 'sync_cursor';
const IGNORED_CONTENT_KEYS = new Set(['version', 'updated_at', 'teacher_id']);

export function getSyncCursor(metaRows) {
  const row = metaRows?.find?.((item) => item.key === CURSOR_KEY);
  return Number(row?.value ?? 0) || 0;
}

async function readCursor(db) {
  const row = await db.meta.get(CURSOR_KEY);
  return Number(row?.value ?? 0) || 0;
}
async function writeCursor(db, value) {
  await db.meta.put({ key: CURSOR_KEY, value });
}

const ENTITY_ORDER = Object.freeze([
  'school_year', 'period', 'class_group', 'subject', 'course', 'student', 'assessment', 'grade', 'template',
]);
const ENTITY_RANK = Object.freeze(Object.fromEntries(ENTITY_ORDER.map((name, index) => [name, index])));

function sortOps(ops) {
  return ops.slice().sort((a, b) => {
    const ra = ENTITY_RANK[a.entity] ?? 999;
    const rb = ENTITY_RANK[b.entity] ?? 999;
    if (ra !== rb) return ra - rb;
    return (a.op_seq ?? 0) - (b.op_seq ?? 0);
  });
}

function sameContent(a, b) {
  if (!a || !b) return false;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (IGNORED_CONTENT_KEYS.has(key)) continue;
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) return false;
  }
  return true;
}

function normalizeOp(op) {
  return {
    op_id: op.op_id,
    entity: op.entity,
    id: op.id,
    base_version: op.base_version ?? null,
    data: op.data,
  };
}

async function ensureSession() {
  const session = loadSession();
  if (!session?.accessToken) return { session: null, reason: 'no_session' };
  return { session, reason: null };
}

async function refreshSession() {
  const refreshed = await api.refresh();
  const next = { accessToken: refreshed.access_token, expiresIn: refreshed.expires_in, teacher: refreshed.teacher };
  saveSession(next);
  return next;
}

async function authed(fn) {
  const session = loadSession();
  if (!session?.accessToken) throw Object.assign(new Error('no_session'), { status: 401 });
  try {
    return await fn(session.accessToken);
  } catch (error) {
    if (error?.status === 401) {
      const refreshed = await refreshSession();
      return await fn(refreshed.accessToken);
    }
    throw error;
  }
}

export function pushOutbox(db) {
  return withLock(db.name, () => pushOutboxLocked(db));
}

async function pushOutboxLocked(db) {
  const { session } = await ensureSession();
  if (!session) return { pushed: 0, conflicts: 0, rejected: 0, skipped: 'no_session' };

  await coalescePendingOutbox(db);
  const pending = await db.outbox.where('status').anyOf(['pending', 'rejected']).sortBy('op_seq');
  const queue = sortOps(pending.filter((op) => op.status === 'pending'));
  if (queue.length === 0) return { pushed: 0, conflicts: 0, rejected: 0, skipped: null };

  const results = [];
  for (let i = 0; i < queue.length; i += 50) {
    const batch = queue.slice(i, i + 50).map(normalizeOp);
    const response = await authed((token) => api.push(token, { operations: batch }));
    results.push(...(response.results ?? []));
  }

  let conflicts = 0;
  let rejected = 0;
  let applied = 0;

  await db.transaction('rw', [...ENTITY_TABLES, 'outbox', 'conflicts', 'meta'], async () => {
    for (const result of results) {
      const op = queue.find((item) => item.op_id === result.op_id);
      if (!op) continue;
      if (result.status === 'applied') {
        applied += 1;
        const table = db.table(op.entity);
        const local = await table.get(op.id);
        if (local) await table.put({ ...local, version: result.version });
        await db.outbox.delete(op.op_seq);
        // Une écriture locale plus récente a été acceptée : les conflits antérieurs
        // sur la même entité ne portent plus sur la valeur actuelle de l'appareil.
        const stale = await db.conflicts.where('entity_id').equals(op.id)
          .filter((c) => c.status === 'open' && c.entity === op.entity && (c.op_seq ?? 0) < op.op_seq)
          .toArray();
        for (const c of stale) {
          await db.conflicts.update(c.id, { status: 'resolved_local', resolved_at: new Date().toISOString() });
        }
      } else if (result.status === 'conflict') {
        conflicts += 1;
        await db.outbox.update(op.op_seq, { status: 'conflict', error: null });
        await db.conflicts.put({
          id: op.op_id,
          op_id: op.op_id,
          op_seq: op.op_seq,
          entity: op.entity,
          entity_id: op.id,
          base_version: op.base_version ?? null,
          local_data: op.data,
          server_version: result.server_version ?? null,
          server_data: result.server_data ?? null,
          status: 'open',
          created_at: new Date().toISOString(),
        });
      } else if (result.status === 'rejected') {
        rejected += 1;
        await db.outbox.update(op.op_seq, { status: 'rejected', error: result.reason ?? 'rejected' });
      }
    }
  });

  return { pushed: applied, conflicts, rejected, skipped: null };
}

export function pullChanges(db) {
  return withLock(db.name, () => pullChangesLocked(db));
}

async function pullChangesLocked(db) {
  const { session } = await ensureSession();
  if (!session) return { pulled: 0, skipped: 'no_session' };

  let cursor = await readCursor(db);
  let pulled = 0;
  while (true) {
    const page = await authed((token) => api.pull(token, cursor));
    const changes = page.changes ?? [];
    await db.transaction('rw', [...ENTITY_TABLES, 'outbox', 'conflicts', 'meta'], async () => {
      for (const change of changes) {
        if (!ENTITY_TABLES.includes(change.entity)) continue;
        const localPending = await db.outbox.where('status').anyOf(['pending', 'conflict'])
          .filter((op) => op.entity === change.entity && (op.entity_id ?? op.id) === change.id)
          .first();
        if (localPending) {
          const table = db.table(change.entity);
          const localRow = await table.get(change.id);
          const serverVersion = change.version ?? change.data?.version ?? null;
          // Si la donnée locale correspond déjà au serveur (même version ou même contenu),
          // on nettoie l'outbox sans créer de faux conflit.
          if (((localRow?.version ?? null) === serverVersion && serverVersion !== null)
            || sameContent(localPending.data, change.data)) {
            await db.outbox.delete(localPending.op_seq);
            const existingDirect = await db.conflicts.get(localPending.op_id);
            if (existingDirect) await db.conflicts.update(existingDirect.id, { status: 'resolved_server', resolved_at: new Date().toISOString() });
            if (change.data == null) await table.delete(change.id);
            else await table.put({ ...change.data, teacher_id: db.teacherId, version: serverVersion });
            continue;
          }
          const existingConflict = await db.conflicts.get(localPending.op_id);
          if (!existingConflict || existingConflict.status !== 'open') {
            await db.conflicts.put({
              id: localPending.op_id,
              op_id: localPending.op_id,
              op_seq: localPending.op_seq,
              entity: localPending.entity,
              entity_id: localPending.id,
              base_version: localPending.base_version ?? null,
              local_data: localPending.data,
              server_version: serverVersion,
              server_data: change.data ?? null,
              status: 'open',
              created_at: new Date().toISOString(),
            });
          } else {
            await db.conflicts.update(existingConflict.id, {
              server_version: serverVersion,
              server_data: change.data ?? null,
            });
          }
          await db.outbox.update(localPending.op_seq, { status: 'conflict' });
          continue;
        }
        const table = db.table(change.entity);
        if (change.data == null) {
          await table.delete(change.id);
        } else {
          await table.put({ ...change.data, teacher_id: db.teacherId, version: change.version ?? change.data.version ?? null });
        }
        pulled += 1;
      }
      cursor = page.next_cursor ?? cursor;
      await writeCursor(db, cursor);
    });
    if (!page.has_more) break;
  }
  return { pulled, skipped: null, cursor };
}

export async function syncNow(db) {
  const session = loadSession();
  if (!session) return { ok: false, reason: 'no_session' };
  const push = await pushOutbox(db);
  if (push.skipped === 'no_session') return { ok: false, reason: 'no_session' };
  const pull = await pullChanges(db);
  return { ok: true, push, pull };
}

export async function listConflicts(db) {
  return db.conflicts.where('status').equals('open').reverse().sortBy('created_at');
}

export function listRejectedOps(db) {
  return db.outbox.where('status').equals('rejected').sortBy('op_seq');
}

/** Re-envoie les opérations refusées avec un nouvel op_id (le serveur mémorise les op_id refusés). */
export function retryRejectedOps(db) {
  return withLock(db.name, () => db.transaction('rw', db.outbox, async () => {
    const rejected = await listRejectedOps(db);
    for (const op of rejected) {
      await db.outbox.delete(op.op_seq);
      await enqueuePendingOp(db, {
        entity: op.entity,
        id: op.id,
        base_version: op.base_version ?? null,
        data: op.data,
      });
    }
    return rejected.length;
  }));
}

export function resolveConflict(db, conflictId, choice) {
  return withLock(db.name, () => resolveConflictLocked(db, conflictId, choice));
}

async function resolveConflictLocked(db, conflictId, choice) {
  const conflict = await db.conflicts.get(conflictId);
  if (!conflict) return null;
  if (!['local', 'server', 'later'].includes(choice)) throw new Error('invalid_choice');
  if (choice === 'later') return conflict;

  await db.transaction('rw', [...ENTITY_TABLES, 'outbox', 'conflicts', 'meta'], async () => {
    const table = db.table(conflict.entity);
    const outboxOp = conflict.op_seq != null ? await db.outbox.get(conflict.op_seq) : null;
    if (choice === 'server') {
      if (conflict.server_data == null) {
        await table.delete(conflict.entity_id);
      } else {
        await table.put({ ...conflict.server_data, teacher_id: db.teacherId, version: conflict.server_version ?? null });
      }
      if (outboxOp) await db.outbox.delete(conflict.op_seq);
      await db.conflicts.update(conflictId, { status: 'resolved_server', resolved_at: new Date().toISOString() });
      return;
    }

    // keep local: requeue as a NEW op (old op_id may already be memorized as conflict by server)
    const newerPending = await db.outbox.where('status').equals('pending')
      .filter((op) => op.entity === conflict.entity && (op.entity_id ?? op.id) === conflict.entity_id && (op.op_seq ?? 0) > (conflict.op_seq ?? 0))
      .sortBy('op_seq');
    if (newerPending.length > 0) {
      // Une saisie plus récente existe déjà : on la conserve telle quelle.
      if (outboxOp) await db.outbox.delete(conflict.op_seq);
      await db.conflicts.update(conflictId, { status: 'resolved_local', resolved_at: new Date().toISOString() });
      return;
    }
    const local = conflict.local_data != null
      ? { ...conflict.local_data, teacher_id: db.teacherId, version: conflict.server_version ?? null }
      : null;
    if (local != null) await table.put(local);
    const nextOp = await enqueuePendingOp(db, {
      entity: conflict.entity,
      id: conflict.entity_id,
      base_version: conflict.server_version ?? null,
      data: local,
      overrideBase: true,
    });
    if (outboxOp) await db.outbox.delete(conflict.op_seq);
    await db.conflicts.update(conflictId, { status: 'resolved_local', resolved_at: new Date().toISOString(), requeued_op_id: nextOp.op_id });
  });

  return conflict;
}

/** Résolution explicite en lot demandée par l'enseignant (jamais automatique). */
export async function resolveAllConflicts(db, choice) {
  const conflicts = await listConflicts(db);
  for (const conflict of conflicts) {
    await resolveConflict(db, conflict.id, choice);
  }
  return conflicts.length;
}
