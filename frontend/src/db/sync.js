import { api, loadSession, saveSession } from '../api/client.js';
import { ENTITY_TABLES } from './database.js';
import { newId } from './uuid.js';

const CURSOR_KEY = 'sync_cursor';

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

export async function pushOutbox(db) {
  const { session } = await ensureSession();
  if (!session) return { pushed: 0, conflicts: 0, rejected: 0, skipped: 'no_session' };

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
        if (local && (local.version ?? null) === (op.base_version ?? null)) {
          await table.put({ ...local, version: result.version });
        }
        await db.outbox.delete(op.op_seq);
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

export async function pullChanges(db) {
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
        const localPending = await db.outbox.where('entity_id').equals(change.id).filter((op) => op.entity === change.entity && (op.status === 'pending' || op.status === 'conflict')).first();
        if (localPending) {
          const localRow = await db.table(change.entity).get(change.id);
          const serverVersion = change.version ?? change.data?.version ?? null;
          // Si la donnée locale correspond déjà à la version serveur, on nettoie juste l'outbox.
          if ((localRow?.version ?? null) === serverVersion && serverVersion !== null) {
            await db.outbox.delete(localPending.op_seq);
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

export async function resolveConflict(db, conflictId, choice) {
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

    // keep local: requeue local data with server base version
    if (conflict.local_data != null) {
      await table.put({ ...conflict.local_data, teacher_id: db.teacherId, version: conflict.server_version ?? null });
    }
    if (outboxOp) {
      await db.outbox.update(conflict.op_seq, {
        status: 'pending',
        base_version: conflict.server_version ?? null,
        data: { ...conflict.local_data, teacher_id: db.teacherId, version: conflict.server_version ?? null },
        error: null,
      });
    } else {
      await db.outbox.add({
        op_id: conflict.op_id,
        entity: conflict.entity,
        id: conflict.entity_id,
        base_version: conflict.server_version ?? null,
        data: { ...conflict.local_data, teacher_id: db.teacherId, version: conflict.server_version ?? null },
        status: 'pending',
        created_at: new Date().toISOString(),
      });
    }
    await db.conflicts.update(conflictId, { status: 'resolved_local', resolved_at: new Date().toISOString() });
  });

  return conflict;
}
