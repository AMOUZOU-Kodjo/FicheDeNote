import Dexie from 'dexie';
import { createDatabase, ENTITY_TABLES } from './database.js';
import { createRepository } from './repository.js';
import { ensureLocalProfile, saveLocalProfile, bindLocalProfileToAccount } from './profile.js';
import { gradeId } from './uuid.js';
import { listConflicts, resolveConflict, syncNow } from './sync.js';
import { buildPeriodSnapshot, isPeriodClosed, periodLockMessage } from '../domain/index.js';
import { loadTemplate } from '../exports/templateStore.js';

let currentDb = null;
let currentRepos = null;

async function getPeriodForAssessment(db, assessment) {
  if (!assessment?.period_id) return null;
  return db.table('period').get(assessment.period_id);
}

async function getPeriodForGrade(db, grade) {
  if (!grade?.assessment_id) return null;
  const assessment = await db.table('assessment').get(grade.assessment_id);
  return getPeriodForAssessment(db, assessment);
}

function assertPeriodOpen(period) {
  if (isPeriodClosed(period)) {
    const err = new Error('period_closed');
    err.userMessage = periodLockMessage(period);
    err.period = period;
    throw err;
  }
}

export function createRepositories(db) {
  const base = Object.fromEntries(
    ENTITY_TABLES.map((tableName) => [tableName, createRepository(db, tableName)]),
  );

  const guardedAssessment = {
    ...base.assessment,
    async save(input) {
      const existing = input.id ? await db.table('assessment').get(input.id) : null;
      const period = await getPeriodForAssessment(db, input.period_id ? input : existing);
      assertPeriodOpen(period);
      if (input.period_id && existing?.period_id && input.period_id !== existing.period_id) {
        const target = await db.table('period').get(input.period_id);
        assertPeriodOpen(target);
      }
      return base.assessment.save(input);
    },
    async remove(id) {
      const existing = await db.table('assessment').get(id);
      const period = await getPeriodForAssessment(db, existing);
      assertPeriodOpen(period);
      return base.assessment.remove(id);
    },
  };

  const repos = {
    ...base,
    assessment: guardedAssessment,
    db,
    pendingOutboxCount: () => db.outbox.where('status').equals('pending').count(),
    conflictCount: () => db.table('conflicts').where('status').equals('open').count(),
    listConflicts: () => listConflicts(db),
    resolveConflict: (id, choice) => resolveConflict(db, id, choice),
    syncNow: () => syncNow(db),

    async saveGrade({ assessment_id, student_id, value = null, status = 'present' }) {
      const id = await gradeId(assessment_id, student_id);
      const existing = await db.table('grade').get(id);
      const period = await getPeriodForGrade(db, { assessment_id, ...(existing ?? {}) });
      assertPeriodOpen(period);
      return base.grade.save({ id, assessment_id, student_id, value, status });
    },

    async closePeriod(periodId) {
      const period = await db.table('period').get(periodId);
      if (!period) throw new Error('period_not_found');
      if (isPeriodClosed(period)) return period;
      const [classes, subjects, courses, students, assessments, grades] = await Promise.all([
        base.class_group.list(), base.subject.list(), base.course.list(), base.student.list(), base.assessment.list(), base.grade.list(),
      ]);
      const yearClasses = new Set(classes.filter((c) => c.year_id === period.year_id).map((c) => c.id));
      const yearCourses = courses.filter((c) => yearClasses.has(c.class_id));
      const templateRow = await loadTemplate({ template: base.template });
      const snapshot = buildPeriodSnapshot({
        period,
        template: templateRow.template,
        courses: yearCourses,
        classes,
        subjects,
        students,
        assessments,
        grades,
      });
      return base.period.save({ ...period, status: 'closed', closed_at: snapshot.closed_at, snapshot });
    },

    async reopenPeriod(periodId) {
      const period = await db.table('period').get(periodId);
      if (!period) throw new Error('period_not_found');
      if (!isPeriodClosed(period)) return period;
      // Reopen clears lock state; snapshot is removed so future close creates a fresh one.
      const next = { ...period, status: 'open' };
      delete next.closed_at;
      delete next.snapshot;
      return base.period.save(next);
    },
  };
  return repos;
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
