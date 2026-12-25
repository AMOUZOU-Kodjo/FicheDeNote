import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDatabase } from '../database.js';
import { createRepositories } from '../repositories.js';
import { pullChanges, pushOutbox } from '../sync.js';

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
  localStorage.setItem('carnet-notes:session', JSON.stringify({ accessToken: 't', teacher: { id: 't1' } }));
});

afterEach(async () => {
  for (const db of opened.splice(0)) await db.delete();
  vi.unstubAllGlobals();
  delete globalThis.localStorage;
});

function jsonResponse(body) {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
}

describe('prévention des conflits de synchronisation', () => {
  it('fusionne les frappes successives dans une même note en une seule opération', async () => {
    const db = openDb('t1');
    const repos = createRepositories(db);
    for (const value of ['1', '11', '114', '14']) {
      await repos.saveGrade({ assessment_id: 'a1', student_id: 's1', value });
    }
    const ops = await db.outbox.toArray();
    expect(ops).toHaveLength(1);
    expect(ops[0]).toMatchObject({ entity: 'grade', base_version: null, status: 'pending' });
    expect(ops[0].data.value).toBe('14');
    expect((await db.grade.toArray())[0].value).toBe('14');
  });

  it('pousse une seule opération pour une rafale de saisies, sans conflit', async () => {
    const db = openDb('t1');
    const repos = createRepositories(db);
    const fetchMock = vi.fn(async (_url, { body }) => {
      const operations = JSON.parse(body).operations;
      expect(operations).toHaveLength(1);
      return jsonResponse({ results: operations.map((op) => ({
        op_id: op.op_id, entity: op.entity, id: op.id, status: 'applied', version: 1, server_seq: 1,
      })) });
    });
    vi.stubGlobal('fetch', fetchMock);

    for (const value of ['1', '11', '114', '14']) {
      await repos.saveGrade({ assessment_id: 'a1', student_id: 's1', value });
    }
    const result = await pushOutbox(db);
    expect(result).toMatchObject({ pushed: 1, conflicts: 0, rejected: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await db.outbox.count()).toBe(0);
    expect((await db.grade.toArray())[0]).toMatchObject({ value: '14', version: 1 });
    expect(await db.conflicts.count()).toBe(0);
  });

  it('répare un outbox hérité avec plusieurs ops en attente pour la même note', async () => {
    const db = openDb('t1');
    const repos = createRepositories(db);
    const grade = await repos.saveGrade({ assessment_id: 'a1', student_id: 's1', value: '1' });
    // État hérité : deux opérations supplémentaires avec la même base_version.
    await db.outbox.bulkAdd([
      { op_id: 'legacy-1', entity: 'grade', id: grade.id, base_version: null, data: { ...grade, value: '11' }, status: 'pending', created_at: '2026-12-25T09:31:00.000Z' },
      { op_id: 'legacy-2', entity: 'grade', id: grade.id, base_version: null, data: { ...grade, value: '14' }, status: 'pending', created_at: '2026-12-25T09:31:01.000Z' },
    ]);
    const fetchMock = vi.fn(async (_url, { body }) => {
      const operations = JSON.parse(body).operations;
      expect(operations).toHaveLength(1);
      expect(operations[0].data.value).toBe('14');
      return jsonResponse({ results: operations.map((op) => ({
        op_id: op.op_id, entity: op.entity, id: op.id, status: 'applied', version: 1, server_seq: 1,
      })) });
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await pushOutbox(db);
    expect(result).toMatchObject({ pushed: 1, conflicts: 0 });
    expect(await db.outbox.count()).toBe(0);
  });

  it('ne crée pas de faux conflit au pull quand la donnée locale est identique au serveur', async () => {
    const db = openDb('t1');
    const repos = createRepositories(db);
    const grade = await repos.saveGrade({ assessment_id: 'a1', student_id: 's1', value: '14' });
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({
      cursor: 0,
      next_cursor: 1,
      has_more: false,
      changes: [{ server_seq: 1, entity: 'grade', id: grade.id, version: 1, status: 'applied', data: { ...grade, version: 1 } }],
    })));

    const result = await pullChanges(db);
    expect(result.pulled).toBe(0);
    expect(await db.outbox.count()).toBe(0);
    expect(await db.conflicts.count()).toBe(0);
    expect((await db.grade.get(grade.id)).version).toBe(1);
  });
});
