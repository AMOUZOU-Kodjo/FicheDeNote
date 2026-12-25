import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDatabase } from '../database.js';
import { createRepositories } from '../repositories.js';
import { listRejectedOps, pullChanges, pushOutbox, retryRejectedOps } from '../sync.js';

const opened = [];
function openDb(teacherId) {
  const db = createDatabase(teacherId);
  opened.push(db);
  return db;
}

beforeEach(() => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
});

afterEach(async () => {
  for (const db of opened.splice(0)) await db.delete();
  vi.restoreAllMocks();
  delete globalThis.localStorage;
});

describe('sync locale', () => {
  it('push envoie les opérations pending puis les marque appliquées', async () => {
    localStorage.setItem('carnet-notes:session', JSON.stringify({ accessToken: 't', teacher: { id: 't1' } }));
    const db = openDb('t1');
    const repos = createRepositories(db);
    await repos.subject.save({ id: 's1', name: 'Maths' });

    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({
      results: [{ op_id: (await db.outbox.toArray())[0].op_id, entity: 'subject', id: 's1', status: 'applied', version: 1, server_seq: 1 }],
    }), { status: 200, headers: { 'content-type': 'application/json' } }));

    const result = await pushOutbox(db);
    expect(result.pushed).toBe(1);
    expect(await db.outbox.count()).toBe(0);
    expect((await db.table('subject').get('s1')).version).toBe(1);
  });

  it('pull applique les changements serveur sans créer d’outbox', async () => {
    localStorage.setItem('carnet-notes:session', JSON.stringify({ accessToken: 't', teacher: { id: 't1' } }));
    const db = openDb('t1');
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({
      cursor: 0,
      next_cursor: 2,
      has_more: false,
      changes: [{ server_seq: 2, entity: 'subject', id: 's1', version: 3, status: 'applied', data: { id: 's1', teacher_id: 't1', name: 'SVT' } }],
    }), { status: 200, headers: { 'content-type': 'application/json' } }));

    const result = await pullChanges(db);
    expect(result.pulled).toBe(1);
    expect((await db.table('subject').get('s1')).name).toBe('SVT');
    expect(await db.outbox.count()).toBe(0);
    expect((await db.meta.get('sync_cursor')).value).toBe(2);
  });

  it('les opérations refusées sont listées puis renvoyées avec un nouvel op_id', async () => {
    localStorage.setItem('carnet-notes:session', JSON.stringify({ accessToken: 't', teacher: { id: 't1' } }));
    const db = openDb('t1');
    const repos = createRepositories(db);
    await repos.subject.save({ id: 's1', name: 'Maths' });
    const firstOp = (await db.outbox.toArray())[0];
    await db.outbox.update(firstOp.op_seq, { status: 'rejected', error: 'parent_missing' });

    expect((await listRejectedOps(db)).map((op) => op.error)).toEqual(['parent_missing']);
    expect(await repos.rejectedOutboxCount()).toBe(1);

    const count = await retryRejectedOps(db);
    expect(count).toBe(1);
    const pending = await db.outbox.where('status').equals('pending').toArray();
    expect(pending).toHaveLength(1);
    expect(pending[0].op_id).not.toBe(firstOp.op_id);
    expect(pending[0].data.name).toBe('Maths');
    expect(await repos.rejectedOutboxCount()).toBe(0);
  });
});
