import { afterEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { createDatabase } from '../database.js';
import { attachLocalDataToAccount, closeRepositories, createRepositories } from '../repositories.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

const created = [];
function openDb(teacherId) {
  const db = createDatabase(teacherId);
  created.push(db);
  return db;
}

afterEach(async () => {
  await closeRepositories();
  for (const db of created.splice(0)) await db.delete();
  for (const name of await Dexie.getDatabaseNames()) {
    if (name.startsWith('carnet-notes-test-')) await Dexie.delete(name);
  }
  delete globalThis.localStorage;
});

describe('rattachement du profil local au compte', () => {
  it('copie les données et l’outbox vers la base du compte sans perte (Dexie v4)', async () => {
    const storage = memoryStorage();
    globalThis.localStorage = storage;
    storage.setItem('carnet-notes:local-profile', JSON.stringify({
      id: 'test-local-1', name: '', establishment: '', lastSaisie: null, accountBound: false,
    }));

    const localDb = openDb('test-local-1');
    const repos = createRepositories(localDb);
    const student = await repos.student.save({ last_name: 'Doe', first_names: 'Jean', sex: 'M' });
    localDb.close();

    const attached = await attachLocalDataToAccount({ id: 'test-account-1', email: 'a@b.com', name: 'Prof' });
    expect(attached.moved).toBe(true);
    expect(attached.keptExistingAccountDb).toBe(false);
    expect(await Dexie.exists('carnet-notes-test-local-1')).toBe(false);
    expect(JSON.parse(storage.getItem('carnet-notes:local-profile'))).toMatchObject({
      id: 'test-account-1', email: 'a@b.com', accountBound: true,
    });

    const accountDb = openDb('test-account-1');
    const students = await accountDb.student.toArray();
    expect(students).toHaveLength(1);
    expect(students[0]).toMatchObject({ id: student.id, last_name: 'Doe', teacher_id: 'test-account-1' });
    const ops = await accountDb.outbox.toArray();
    expect(ops).toHaveLength(1);
    expect(ops[0]).toMatchObject({ entity: 'student', id: student.id, status: 'pending' });
    expect(ops[0].data.teacher_id).toBe('test-account-1');
  });
});
