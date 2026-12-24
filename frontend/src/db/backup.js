import { ENTITY_TABLES } from './database.js';

export const BACKUP_FORMAT = 'carnet-notes-backup';
export const BACKUP_VERSION = 1;
export const BACKUP_TABLES = Object.freeze([...ENTITY_TABLES, 'outbox', 'meta']);

/** Lecture complète dans une transaction : entités, outbox et meta. */
export async function exportBackup(db) {
  const tables = {};
  await db.transaction('r', [...BACKUP_TABLES], async () => {
    for (const name of BACKUP_TABLES) {
      tables[name] = await db.table(name).toArray();
    }
  });
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    teacher_id: db.teacherId,
    exported_at: new Date().toISOString(),
    tables,
  };
}

export function validateBackup(data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid backup: expected object');
  }
  if (data.format !== BACKUP_FORMAT) throw new Error('Invalid backup: unknown format');
  if (data.version !== BACKUP_VERSION) throw new Error('Invalid backup: unsupported version');
  if (typeof data.teacher_id !== 'string') throw new Error('Invalid backup: missing teacher_id');
  if (data.tables === null || typeof data.tables !== 'object' || Array.isArray(data.tables)) {
    throw new Error('Invalid backup: missing tables');
  }
  const tableKeys = Object.keys(data.tables);
  if (tableKeys.length !== BACKUP_TABLES.length || tableKeys.some((key) => !BACKUP_TABLES.includes(key))) {
    throw new Error('Invalid backup: unexpected tables');
  }
  for (const name of BACKUP_TABLES) {
    const rows = data.tables[name];
    if (!Array.isArray(rows)) throw new Error(`Invalid backup: ${name} must be an array`);
    for (const row of rows) {
      if (row === null || typeof row !== 'object' || Array.isArray(row)) {
        throw new Error(`Invalid backup: bad row in ${name}`);
      }
      if (name === 'outbox') {
        if (typeof row.op_id !== 'string' || typeof row.entity !== 'string' || typeof row.id !== 'string') {
          throw new Error('Invalid backup: bad outbox operation');
        }
      } else if (name === 'meta') {
        if (typeof row.key !== 'string') throw new Error('Invalid backup: bad meta entry');
      } else if (typeof row.id !== 'string') {
        throw new Error(`Invalid backup: bad id in ${name}`);
      }
    }
  }
  return data;
}

export function parseBackupJson(text) {
  if (typeof text !== 'string') throw new Error('Invalid backup file: expected text');
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Invalid backup file: malformed JSON');
  }
  return validateBackup(parsed);
}

export function serializeBackup(backup) {
  return JSON.stringify(validateBackup(backup), null, 2);
}

export function backupSummary(backup) {
  validateBackup(backup);
  const entityRows = ENTITY_TABLES.reduce((sum, name) => sum + backup.tables[name].length, 0);
  return {
    exported_at: backup.exported_at,
    entities: entityRows,
    outbox: backup.tables.outbox.length,
    perTable: Object.fromEntries(BACKUP_TABLES.map((name) => [name, backup.tables[name].length])),
  };
}

/**
 * `merge` conserve les opérations locales non synchronisées et déduplique l'outbox par `op_id`.
 * `replace` restaure fidèlement le fichier et exige une confirmation explicite dans l'interface.
 */
export async function importBackup(db, data, { mode = 'merge' } = {}) {
  const backup = validateBackup(data);
  const teacherId = db.teacherId;
  const entityRows = ENTITY_TABLES.reduce((sum, name) => sum + backup.tables[name].length, 0);
  const outboxRows = backup.tables.outbox.length;

  await db.transaction('rw', [...BACKUP_TABLES], async () => {
    if (mode === 'replace') {
      for (const name of BACKUP_TABLES) await db.table(name).clear();
      for (const name of ENTITY_TABLES) {
        const rows = backup.tables[name].map((row) => ({ ...row, teacher_id: teacherId }));
        if (rows.length > 0) await db.table(name).bulkPut(rows);
      }
      const outbox = backup.tables.outbox.map(({ op_seq, ...row }) => ({
        ...row,
        data: { ...row.data, teacher_id: teacherId },
      }));
      if (outbox.length > 0) await db.outbox.bulkAdd(outbox);
      if (backup.tables.meta.length > 0) await db.meta.bulkPut(backup.tables.meta);
      return;
    }
    if (mode !== 'merge') throw new Error(`Unknown import mode: ${mode}`);

    for (const name of ENTITY_TABLES) {
      const rows = backup.tables[name].map((row) => ({ ...row, teacher_id: teacherId }));
      if (rows.length > 0) await db.table(name).bulkPut(rows);
    }
    const existingOps = new Set((await db.outbox.toArray()).map((op) => op.op_id));
    const newOps = backup.tables.outbox
      .filter((op) => !existingOps.has(op.op_id))
      .map(({ op_seq, ...op }) => ({ ...op, data: { ...op.data, teacher_id: teacherId } }));
    if (newOps.length > 0) await db.outbox.bulkAdd(newOps);

    const existingMeta = new Set((await db.meta.toArray()).map((entry) => entry.key));
    const newMeta = backup.tables.meta.filter((entry) => !existingMeta.has(entry.key));
    if (newMeta.length > 0) await db.meta.bulkAdd(newMeta);
  });

  return { mode, entities: entityRows, outbox: outboxRows };
}
