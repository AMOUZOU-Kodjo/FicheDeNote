import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

const ENTITY_TABLES = [
  'school_year',
  'period',
  'class_group',
  'subject',
  'course',
  'student',
  'assessment',
  'grade',
  'template',
];

export function openStore(dbPath) {
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  migrate(db);
  ensureColumn(db, 'applied_ops', 'data', 'TEXT');
  return db;
}

function ensureColumn(db, table, column, type) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((r) => r.name);
  if (!cols.includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS teachers (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS refresh_sessions (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      revoked_at TEXT,
      replaced_by TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_refresh_token ON refresh_sessions(token_hash);
    CREATE TABLE IF NOT EXISTS server_seq (
      teacher_id TEXT PRIMARY KEY REFERENCES teachers(id) ON DELETE CASCADE,
      seq INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS applied_ops (
      teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      op_id TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      status TEXT NOT NULL,
      version INTEGER,
      server_seq INTEGER,
      reason TEXT,
      data TEXT,
      created_at TEXT NOT NULL,
      PRIMARY KEY (teacher_id, op_id)
    );
  `);

  const columns = {
    school_year: ['label TEXT', 'period_type TEXT', 'start_date TEXT', 'end_date TEXT'],
    period: ['year_id TEXT', '"order" INTEGER', 'weight REAL', 'status TEXT', 'closed_at TEXT', 'snapshot TEXT'],
    class_group: ['year_id TEXT', 'name TEXT', 'level TEXT'],
    subject: ['name TEXT'],
    course: ['class_id TEXT', 'subject_id TEXT', 'coefficient REAL', 'formula TEXT'],
    student: ['class_id TEXT', 'last_name TEXT', 'first_names TEXT', 'sex TEXT', 'matricule TEXT', 'birth_date TEXT', 'status TEXT'],
    assessment: ['course_id TEXT', 'period_id TEXT', 'type TEXT', 'label TEXT', 'date TEXT', 'max_score REAL'],
    grade: ['assessment_id TEXT', 'student_id TEXT', 'value REAL', 'status TEXT'],
    template: ['name TEXT', 'settings TEXT'],
  };

  for (const table of ENTITY_TABLES) {
    const extra = (columns[table] ?? []).join(',\n        ');
    db.exec(`
      CREATE TABLE IF NOT EXISTS ${table} (
        id TEXT NOT NULL,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        version INTEGER,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        data TEXT NOT NULL,
        ${extra ? extra + ',' : ''}
        PRIMARY KEY (teacher_id, id)
      );
      CREATE INDEX IF NOT EXISTS idx_${table}_teacher_version ON ${table}(teacher_id, version);
    `);
  }
}

export function now() {
  return new Date().toISOString();
}

export function createTeacher(db, { email, name = '', passwordHash }) {
  const teacher = {
    id: randomUUID(),
    email: email.toLowerCase(),
    name,
    password_hash: passwordHash,
    created_at: now(),
    updated_at: now(),
  };
  db.prepare(
    `INSERT INTO teachers (id, email, name, password_hash, created_at, updated_at)
     VALUES (@id, @email, @name, @password_hash, @created_at, @updated_at)`,
  ).run(teacher);
  db.prepare('INSERT INTO server_seq (teacher_id, seq) VALUES (?, 0)').run(teacher.id);
  return teacher;
}

export function getTeacherByEmail(db, email) {
  return db.prepare('SELECT * FROM teachers WHERE email = ?').get(email.toLowerCase()) ?? null;
}
export function getTeacherById(db, id) {
  return db.prepare('SELECT id, email, name, created_at, updated_at FROM teachers WHERE id = ?').get(id) ?? null;
}

export function saveRefreshSession(db, { id, teacherId, tokenHash, expiresAt }) {
  db.prepare(
    `INSERT INTO refresh_sessions (id, teacher_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(id, teacherId, tokenHash, expiresAt, now());
}
export function getRefreshSessionByHash(db, tokenHash) {
  return db.prepare('SELECT * FROM refresh_sessions WHERE token_hash = ?').get(tokenHash) ?? null;
}
export function revokeRefreshSession(db, id, replacedBy = null) {
  db.prepare('UPDATE refresh_sessions SET revoked_at = ?, replaced_by = ? WHERE id = ? AND revoked_at IS NULL')
    .run(now(), replacedBy, id);
}
export function revokeAllRefreshSessions(db, teacherId) {
  db.prepare('UPDATE refresh_sessions SET revoked_at = ? WHERE teacher_id = ? AND revoked_at IS NULL')
    .run(now(), teacherId);
}

export function nextSeq(db, teacherId) {
  const row = db.prepare('UPDATE server_seq SET seq = seq + 1 WHERE teacher_id = ? RETURNING seq').get(teacherId);
  return row.seq;
}

export function getAppliedOp(db, teacherId, opId) {
  return db.prepare('SELECT * FROM applied_ops WHERE teacher_id = ? AND op_id = ?').get(teacherId, opId) ?? null;
}
export function recordAppliedOp(db, record) {
  db.prepare(
    `INSERT INTO applied_ops (teacher_id, op_id, entity, entity_id, status, version, server_seq, reason, data, created_at)
     VALUES (@teacher_id, @op_id, @entity, @entity_id, @status, @version, @server_seq, @reason, @data, @created_at)`,
  ).run(record);
}

export function getEntity(db, table, teacherId, id) {
  return db.prepare(`SELECT * FROM ${table} WHERE teacher_id = ? AND id = ?`).get(teacherId, id) ?? null;
}
export function upsertEntity(db, table, row) {
  db.prepare(
    `INSERT INTO ${table} (id, teacher_id, version, updated_at, deleted_at, data)
     VALUES (@id, @teacher_id, @version, @updated_at, @deleted_at, @data)
     ON CONFLICT(teacher_id, id) DO UPDATE SET
       version=excluded.version,
       updated_at=excluded.updated_at,
       deleted_at=excluded.deleted_at,
       data=excluded.data`,
  ).run(row);
}

export function pullChanges(db, teacherId, cursor, limit) {
  return db.prepare(
    `SELECT entity, entity_id as id, version, server_seq, status, data, reason
     FROM (
       SELECT entity, entity_id, version, server_seq, status, data, reason
       FROM applied_ops
       WHERE teacher_id = ? AND server_seq IS NOT NULL AND server_seq > ? AND status = 'applied'
       ORDER BY server_seq ASC
       LIMIT ?
     ) ORDER BY server_seq ASC`,
  ).all(teacherId, cursor, limit);
}

export { ENTITY_TABLES };
