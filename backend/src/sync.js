import { ENTITY_TABLES, getAppliedOp, getEntity, nextSeq, now, pullChanges, recordAppliedOp, upsertEntity } from './store.js';

const TABLE_SET = new Set(ENTITY_TABLES);

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function handlePush(db, teacher, body) {
  const operations = Array.isArray(body?.operations) ? body.operations : null;
  if (!operations) {
    const err = new Error('invalid_operations');
    err.status = 400;
    throw err;
  }

  const results = [];
  // Lock teacher sequence row for the whole push transaction.
  const tx = db.prepare('BEGIN IMMEDIATE');
  const commit = db.prepare('COMMIT');
  const rollback = db.prepare('ROLLBACK');
  tx.run();
  try {
    db.prepare('SELECT seq FROM server_seq WHERE teacher_id = ?').get(teacher.id);
    for (const op of operations) {
      results.push(applyOperation(db, teacher, op));
    }
    commit.run();
  } catch (error) {
    rollback.run();
    throw error;
  }
  return { results };
}

function reject(reason) {
  return { status: 'rejected', reason };
}

function applied(record) {
  return { status: 'applied', version: record.version, server_seq: record.server_seq };
}

function conflict(record) {
  return { status: 'conflict', server_version: record.server_version, server_data: record.server_data };
}

function asResult(op, outcome) {
  return { op_id: op?.op_id ?? null, entity: op?.entity ?? null, id: op?.id ?? null, ...outcome };
}

function parseEntityData(row) {
  if (!row?.data) return null;
  try { return JSON.parse(row.data); } catch { return null; }
}

function periodIsClosedEntity(entity) {
  return entity?.status === 'closed';
}

function getPeriodEntity(db, teacherId, periodId) {
  if (!periodId) return null;
  const row = getEntity(db, 'period', teacherId, periodId);
  return parseEntityData(row);
}

function getAssessmentPeriod(db, teacherId, assessmentId) {
  if (!assessmentId) return null;
  const row = getEntity(db, 'assessment', teacherId, assessmentId);
  const assessment = parseEntityData(row);
  return getPeriodEntity(db, teacherId, assessment?.period_id);
}

function closedPeriodReason(db, teacher, op, entity, current) {
  if (op.entity === 'period') {
    const currentEntity = parseEntityData(current);
    // Allow reopening a closed period (status closed -> open). Any other change to a closed period is rejected.
    if (periodIsClosedEntity(currentEntity) && entity?.status !== 'open') return 'period_closed';
    // Also disallow creating a period directly as closed without snapshot? not needed.
    return null;
  }
  if (op.entity === 'assessment') {
    const currentEntity = parseEntityData(current);
    const targetPeriod = getPeriodEntity(db, teacher.id, entity?.period_id);
    if (periodIsClosedEntity(targetPeriod)) return 'period_closed';
    const sourcePeriod = getPeriodEntity(db, teacher.id, currentEntity?.period_id);
    if (periodIsClosedEntity(sourcePeriod)) return 'period_closed';
    return null;
  }
  if (op.entity === 'grade') {
    const targetPeriod = getAssessmentPeriod(db, teacher.id, entity?.assessment_id);
    if (periodIsClosedEntity(targetPeriod)) return 'period_closed';
    const currentEntity = parseEntityData(current);
    const sourcePeriod = getAssessmentPeriod(db, teacher.id, currentEntity?.assessment_id);
    if (periodIsClosedEntity(sourcePeriod)) return 'period_closed';
    return null;
  }
  return null;
}

function applyOperation(db, teacher, op) {
  if (!isObject(op) || typeof op.op_id !== 'string' || typeof op.entity !== 'string' || typeof op.id !== 'string') {
    return asResult(op, reject('invalid_operation'));
  }
  if (!TABLE_SET.has(op.entity)) {
    return asResult(op, reject('unknown_entity'));
  }
  if (op.base_version !== null && op.base_version !== undefined && !Number.isInteger(op.base_version)) {
    return asResult(op, reject('invalid_base_version'));
  }
  if (!isObject(op.data)) {
    return asResult(op, reject('invalid_data'));
  }

  const existingOp = getAppliedOp(db, teacher.id, op.op_id);
  if (existingOp) {
    return asResult(op, {
      status: existingOp.status,
      version: existingOp.version ?? undefined,
      server_seq: existingOp.server_seq ?? undefined,
      reason: existingOp.reason ?? undefined,
    });
  }

  const current = getEntity(db, op.entity, teacher.id, op.id);
  const baseVersion = op.base_version ?? null;
  const currentVersion = current?.version ?? null;
  if (baseVersion !== currentVersion) {
    const record = {
      teacher_id: teacher.id,
      op_id: op.op_id,
      entity: op.entity,
      entity_id: op.id,
      status: 'conflict',
      version: null,
      server_seq: null,
      reason: null,
      data: current ? current.data : null,
      created_at: now(),
    };
    recordAppliedOp(db, record);
    return asResult(op, conflict({
      server_version: currentVersion,
      server_data: current ? JSON.parse(current.data) : null,
    }));
  }

  // teacher_id always comes from authenticated teacher
  const entity = { ...op.data, id: op.id, teacher_id: teacher.id };
  if (entity.teacher_id !== teacher.id) {
    return asResult(op, reject('teacher_mismatch'));
  }

  // parent ownership checks (minimal: referenced ids must belong to same teacher if present)
  const ownershipError = validateOwnership(db, teacher.id, op.entity, entity);
  if (ownershipError) {
    recordAppliedOp(db, { teacher_id: teacher.id, op_id: op.op_id, entity: op.entity, entity_id: op.id, status: 'rejected', version: null, server_seq: null, reason: ownershipError, data: null, created_at: now() });
    return asResult(op, reject(ownershipError));
  }

  const closedReason = closedPeriodReason(db, teacher, op, entity, current);
  if (closedReason) {
    recordAppliedOp(db, { teacher_id: teacher.id, op_id: op.op_id, entity: op.entity, entity_id: op.id, status: 'rejected', version: null, server_seq: null, reason: closedReason, data: null, created_at: now() });
    return asResult(op, reject(closedReason));
  }

  const seq = nextSeq(db, teacher.id);
  const version = (currentVersion ?? 0) + 1;
  const row = {
    id: op.id,
    teacher_id: teacher.id,
    version,
    updated_at: now(),
    deleted_at: entity.deleted_at ?? null,
    data: JSON.stringify(entity),
  };
  upsertEntity(db, op.entity, row);
  recordAppliedOp(db, {
    teacher_id: teacher.id,
    op_id: op.op_id,
    entity: op.entity,
    entity_id: op.id,
    status: 'applied',
    version,
    server_seq: seq,
    reason: null,
    data: JSON.stringify(entity),
    created_at: now(),
  });
  return asResult(op, applied({ version, server_seq: seq }));
}

function owned(db, table, teacherId, id) {
  if (!id) return true;
  return !!getEntity(db, table, teacherId, id);
}

function validateOwnership(db, teacherId, entityName, data) {
  const checks = [];
  if (entityName === 'period') checks.push(['school_year', data.year_id]);
  if (entityName === 'class_group') checks.push(['school_year', data.year_id]);
  if (entityName === 'course') checks.push(['class_group', data.class_id], ['subject', data.subject_id]);
  if (entityName === 'student') checks.push(['class_group', data.class_id]);
  if (entityName === 'assessment') checks.push(['course', data.course_id], ['period', data.period_id]);
  if (entityName === 'grade') checks.push(['assessment', data.assessment_id], ['student', data.student_id]);
  for (const [table, id] of checks) {
    if (id && !owned(db, table, teacherId, id)) return 'foreign_owner_mismatch';
  }
  return null;
}

export function handlePull(db, teacher, { cursor, limit }) {
  const safeCursor = Number.isFinite(cursor) && cursor >= 0 ? cursor : 0;
  const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.min(limit, 500) : 100;
  const rows = pullChanges(db, teacher.id, safeCursor, safeLimit);
  const changes = rows.map((row) => ({
    server_seq: row.server_seq,
    entity: row.entity,
    id: row.id,
    version: row.version,
    status: row.status,
    data: row.data ? JSON.parse(row.data) : null,
  }));
  const nextCursor = changes.length > 0 ? changes[changes.length - 1].server_seq : safeCursor;
  return { cursor: safeCursor, next_cursor: nextCursor, has_more: changes.length === safeLimit, changes };
}
