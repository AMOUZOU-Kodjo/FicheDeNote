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

export async function openStore(options = {}) {
  const databaseUrl = typeof options === 'string' ? '' : (options.databaseUrl ?? process.env.DATABASE_URL ?? '');
  const dbPath = typeof options === 'string' ? options : (options.dbPath ?? process.env.DB_PATH ?? ':memory:');
  if (databaseUrl) {
    const store = await openPostgresStore(databaseUrl);
    await migrate(store);
    return store;
  }
  const store = openSqliteStore(dbPath);
  await migrate(store);
  return store;
}

function openSqliteStore(dbPath) {
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  return createStore({
    kind: 'sqlite',
    async query(sql, params = []) {
      const stmt = db.prepare(toSqlite(sql));
      const args = toSqliteParams(params);
      if (/^\s*(select|with|update .* returning|insert .* returning)/i.test(sql)) {
        return stmt.all(...args);
      }
      const info = stmt.run(...args);
      return { changes: info.changes, rows: [] };
    },
    async close() { db.close(); },
    _db: db,
  });
}

async function openPostgresStore(databaseUrl) {
  let pg;
  try {
    pg = await import('pg');
  } catch {
    const err = new Error('pg_driver_missing');
    err.hint = 'Installez la dépendance backend "pg" (npm install pg) pour utiliser DATABASE_URL/Postgres.';
    throw err;
  }
  const Pool = pg.Pool ?? pg.default?.Pool;
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: needsSsl(databaseUrl) ? { rejectUnauthorized: false } : undefined,
  });
  return createStore({
    kind: 'postgres',
    async query(sql, params = []) {
      const res = await pool.query(toPg(sql), params);
      return res.rows;
    },
    async close() { await pool.end(); },
    _pool: pool,
  });
}

function needsSsl(url) {
  return /sslmode=require/i.test(url) || /neon\.tech/i.test(url) || process.env.PGSSLMODE === 'require';
}

function toSqlite(sql) {
  let i = 0;
  return sql.replace(/\$\d+/g, () => `?`).replace(/::jsonb/g, '').replace(/::text/g, '');
}
function toSqliteParams(params) {
  return params.map((v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v));
}
function toPg(sql) {
  // $n placeholders already used.
  return sql.replace(/INTEGER PRIMARY KEY AUTOINCREMENT/g, 'BIGSERIAL PRIMARY KEY');
}

function createStore(driver) {
  return { driver, kind: driver.kind };
}

async function q(store, sql, params = []) {
  const rows = await store.driver.query(sql, params);
  return Array.isArray(rows) ? rows : [];
}
async function one(store, sql, params = []) {
  const rows = await q(store, sql, params);
  return rows[0] ?? null;
}
async function exec(store, sql, params = []) {
  await store.driver.query(sql, params);
}

function asJson(value) {
  if (value == null) return null;
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return null; }
  }
  return value;
}
function jsonParam(value) {
  return value == null ? null : JSON.stringify(value);
}

async function migrate(store) {
  const idType = 'TEXT';
  const nowType = 'TEXT';
  const statements = [
    `CREATE TABLE IF NOT EXISTS teachers (
      id ${idType} PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      created_at ${nowType} NOT NULL,
      updated_at ${nowType} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS refresh_sessions (
      id ${idType} PRIMARY KEY,
      teacher_id ${idType} NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      expires_at ${nowType} NOT NULL,
      created_at ${nowType} NOT NULL,
      revoked_at ${nowType},
      replaced_by TEXT
    )`,
    `CREATE INDEX IF NOT EXISTS idx_refresh_token ON refresh_sessions(token_hash)`,
    `CREATE TABLE IF NOT EXISTS server_seq (
      teacher_id ${idType} PRIMARY KEY REFERENCES teachers(id) ON DELETE CASCADE,
      seq INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS applied_ops (
      teacher_id ${idType} NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      op_id TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      status TEXT NOT NULL,
      version INTEGER,
      server_seq INTEGER,
      reason TEXT,
      data TEXT,
      created_at ${nowType} NOT NULL,
      PRIMARY KEY (teacher_id, op_id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_applied_ops_seq ON applied_ops(teacher_id, server_seq)`,
    `CREATE TABLE IF NOT EXISTS password_resets (
      token_hash TEXT PRIMARY KEY,
      teacher_id ${idType} NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      expires_at ${nowType} NOT NULL,
      used_at ${nowType},
      created_at ${nowType} NOT NULL
    )`,
  ];

  for (const sql of statements) await exec(store, sql);

  for (const table of ENTITY_TABLES) {
    await exec(store, `
      CREATE TABLE IF NOT EXISTS ${table} (
        id ${idType} NOT NULL,
        teacher_id ${idType} NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        version INTEGER,
        updated_at ${nowType} NOT NULL,
        deleted_at ${nowType},
        data TEXT NOT NULL,
        PRIMARY KEY (teacher_id, id)
      )`);
    await exec(store, `CREATE INDEX IF NOT EXISTS idx_${table}_teacher_version ON ${table}(teacher_id, version)`);
  }
}

export function now() {
  return new Date().toISOString();
}

export async function createTeacher(store, { email, name = '', passwordHash }) {
  const teacher = {
    id: randomUUID(),
    email: email.toLowerCase(),
    name,
    password_hash: passwordHash,
    created_at: now(),
    updated_at: now(),
  };
  await exec(store,
    `INSERT INTO teachers (id, email, name, password_hash, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [teacher.id, teacher.email, teacher.name, teacher.password_hash, teacher.created_at, teacher.updated_at],
  );
  await exec(store, 'INSERT INTO server_seq (teacher_id, seq) VALUES ($1, 0)', [teacher.id]);
  return teacher;
}

export async function getTeacherByEmail(store, email) {
  return await one(store, 'SELECT * FROM teachers WHERE email = $1', [email.toLowerCase()]);
}
export async function getTeacherById(store, id) {
  return await one(store, 'SELECT id, email, name, created_at, updated_at FROM teachers WHERE id = $1', [id]);
}

export async function saveRefreshSession(store, { id, teacherId, tokenHash, expiresAt }) {
  await exec(store,
    `INSERT INTO refresh_sessions (id, teacher_id, token_hash, expires_at, created_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [id, teacherId, tokenHash, expiresAt, now()],
  );
}
export async function getRefreshSessionByHash(store, tokenHash) {
  return await one(store, 'SELECT * FROM refresh_sessions WHERE token_hash = $1', [tokenHash]);
}
export async function revokeRefreshSession(store, id, replacedBy = null) {
  await exec(store, 'UPDATE refresh_sessions SET revoked_at = $1, replaced_by = $2 WHERE id = $3 AND revoked_at IS NULL', [now(), replacedBy, id]);
}
export async function revokeAllRefreshSessions(store, teacherId) {
  await exec(store, 'UPDATE refresh_sessions SET revoked_at = $1 WHERE teacher_id = $2 AND revoked_at IS NULL', [now(), teacherId]);
}

export async function savePasswordReset(store, { tokenHash, teacherId, expiresAt }) {
  await exec(store, `INSERT INTO password_resets (token_hash, teacher_id, expires_at, created_at) VALUES ($1, $2, $3, $4)`, [tokenHash, teacherId, expiresAt, now()]);
}
export async function getPasswordReset(store, tokenHash) {
  return await one(store, 'SELECT * FROM password_resets WHERE token_hash = $1', [tokenHash]);
}
export async function markPasswordResetUsed(store, tokenHash) {
  await exec(store, 'UPDATE password_resets SET used_at = $1 WHERE token_hash = $2', [now(), tokenHash]);
}
export async function updateTeacherPassword(store, teacherId, passwordHash) {
  await exec(store, 'UPDATE teachers SET password_hash = $1, updated_at = $2 WHERE id = $3', [passwordHash, now(), teacherId]);
}

export async function nextSeq(store, teacherId) {
  const row = await one(store, 'UPDATE server_seq SET seq = seq + 1 WHERE teacher_id = $1 RETURNING seq', [teacherId]);
  return row.seq;
}

export async function getAppliedOp(store, teacherId, opId) {
  return await one(store, 'SELECT * FROM applied_ops WHERE teacher_id = $1 AND op_id = $2', [teacherId, opId]);
}
export async function recordAppliedOp(store, record) {
  await exec(store,
    `INSERT INTO applied_ops (teacher_id, op_id, entity, entity_id, status, version, server_seq, reason, data, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [record.teacher_id, record.op_id, record.entity, record.entity_id, record.status, record.version ?? null, record.server_seq ?? null, record.reason ?? null, record.data ?? null, record.created_at],
  );
}

export async function getEntity(store, table, teacherId, id) {
  assertEntityTable(table);
  return await one(store, `SELECT * FROM ${table} WHERE teacher_id = $1 AND id = $2`, [teacherId, id]);
}
export async function upsertEntity(store, table, row) {
  assertEntityTable(table);
  await exec(store,
    `INSERT INTO ${table} (id, teacher_id, version, updated_at, deleted_at, data)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT(teacher_id, id) DO UPDATE SET
       version=excluded.version,
       updated_at=excluded.updated_at,
       deleted_at=excluded.deleted_at,
       data=excluded.data`,
    [row.id, row.teacher_id, row.version ?? null, row.updated_at, row.deleted_at ?? null, row.data],
  );
}

export async function pullChanges(store, teacherId, cursor, limit) {
  return await q(store,
    `SELECT entity, entity_id as id, version, server_seq, status, data, reason
     FROM (
       SELECT entity, entity_id, version, server_seq, status, data, reason
       FROM applied_ops
       WHERE teacher_id = $1 AND server_seq IS NOT NULL AND server_seq > $2 AND status = 'applied'
       ORDER BY server_seq ASC
       LIMIT $3
     ) t ORDER BY server_seq ASC`,
    [teacherId, cursor, limit],
  );
}

export async function withTransaction(store, fn) {
  if (store.kind === 'sqlite') {
    const db = store.driver._db;
    db.prepare('BEGIN IMMEDIATE').run();
    try {
      const result = await fn(store);
      db.prepare('COMMIT').run();
      return result;
    } catch (error) {
      db.prepare('ROLLBACK').run();
      throw error;
    }
  }
  const client = await store.driver._pool.connect();
  const txStore = { ...store, driver: { ...store.driver, query: async (sql, params) => (await client.query(toPg(sql), params)).rows, _pool: store.driver._pool, _client: client } };
  try {
    await client.query('BEGIN');
    const result = await fn(txStore);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function lockTeacher(store, teacherId) {
  if (store.kind === 'sqlite') {
    await one(store, 'SELECT seq FROM server_seq WHERE teacher_id = $1', [teacherId]);
    return;
  }
  // Serialize pushes per teacher (transaction-scoped advisory lock).
  await one(store, 'SELECT pg_advisory_xact_lock(hashtext($1))', [teacherId]);
  await one(store, 'SELECT seq FROM server_seq WHERE teacher_id = $1', [teacherId]);
}

function assertEntityTable(table) {
  if (!ENTITY_TABLES.includes(table)) throw new Error(`unknown_entity_table:${table}`);
}

export function parseData(row) {
  return asJson(row?.data);
}

export { ENTITY_TABLES };
