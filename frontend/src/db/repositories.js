import Dexie from 'dexie';
import { createDatabase, ENTITY_TABLES } from './database.js';
import { createRepository } from './repository.js';
import { ensureLocalProfile, saveLocalProfile, bindLocalProfileToAccount } from './profile.js';
import { gradeId } from './uuid.js';
import { listConflicts, resolveConflict, syncNow } from './sync.js';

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
    conflictCount: () => db.table('conflicts').where('status').equals('open').count(),
    listConflicts: () => listConflicts(db),
    resolveConflict: (id, choice) => resolveConflict(db, id, choice),
    syncNow: () => syncNow(db),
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

/**
 * Rattache les données locales au compte (M4) :
 * - si la base locale est celle du compte, ne fait rien ;
 * - si la base locale actuelle est un profil local non lié, la renomme vers l'id du compte ;
 * - si une base du compte existe déjà, garde la base du compte (pas d'écrasement silencieux).
 */
export async function attachLocalDataToAccount(teacher) {
  const profile = ensureLocalProfile();
  if (profile.id === teacher.id) {
    const next = bindLocalProfileToAccount(teacher);
    await closeRepositories();
    return { profile: next, moved: false, keptExistingAccountDb: false };
  }

  await closeRepositories();
  const sourceName = `carnet-notes-${profile.id}`;
  const targetName = `carnet-notes-${teacher.id}`;
  const targetExists = await Dexie.exists(targetName);
  let moved = false;
  let keptExistingAccountDb = false;

  if (!targetExists && !profile.accountBound) {
    await Dexie.rename(sourceName, targetName);
    moved = true;
  } else if (targetExists) {
    keptExistingAccountDb = true;
  }

  const next = bindLocalProfileToAccount(teacher);
  return { profile: next, moved, keptExistingAccountDb };
}

export { ensureLocalProfile, saveLocalProfile };
