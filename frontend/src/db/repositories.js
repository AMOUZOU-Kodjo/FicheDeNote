import { createDatabase, ENTITY_TABLES } from './database.js';
import { createRepository } from './repository.js';
import { ensureLocalProfile, saveLocalProfile } from './profile.js';
import { gradeId } from './uuid.js';

let currentDb = null;
let currentRepos = null;

export function createRepositories(db) {
  const repos = Object.fromEntries(
    ENTITY_TABLES.map((tableName) => [tableName, createRepository(db, tableName)]),
  );
  return {
    ...repos,
    db,
    pendingOutboxCount: () => db.outbox.where('status').equals('pending').count(),
    async saveGrade({ assessment_id, student_id, value = null, status = 'present' }) {
      const id = await gradeId(assessment_id, student_id);
      return repos.grade.save({ id, assessment_id, student_id, value, status });
    },
  };
}

/** Instance unique pour le profil local courant. */
export function getRepositories() {
  if (!currentRepos) {
    const profile = ensureLocalProfile();
    currentDb = createDatabase(profile.id);
    currentRepos = createRepositories(currentDb);
  }
  return currentRepos;
}

export function closeRepositories() {
  const db = currentDb;
  currentDb = null;
  currentRepos = null;
  return db ? db.close() : Promise.resolve();
}

export { ensureLocalProfile, saveLocalProfile };
