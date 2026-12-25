import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from '../src/server.js';
import { openStore } from '../src/store.js';

process.env.NODE_ENV = 'test';

async function startServer() {
  const db = await openStore(':memory:');
  const { server } = await createServer({ db });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { server, db, base: `http://127.0.0.1:${server.address().port}` };
}

async function request(base, path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json() };
}

function op(entity, id, data, prefix = 'op') {
  return { op_id: `${prefix}-${entity}-${id}`, entity, id, base_version: null, data: { id, ...data } };
}

/** 60 élèves + 4 évaluations + 240 notes, en lots de 50 comme le frontend. */
function buildOperations() {
  const operations = [
    op('school_year', 'y1', { label: '2026-2027', period_type: 'trimestre' }),
    op('period', 'p1', { year_id: 'y1', order: 1, weight: 1, status: 'open' }),
    op('class_group', 'cl1', { year_id: 'y1', name: '6e A' }),
    op('subject', 'su1', { name: 'Mathématiques' }),
    op('course', 'co1', { class_id: 'cl1', subject_id: 'su1', coefficient: 4, formula: 'default' }),
  ];
  const assessmentIds = ['i1', 'i2', 'd1', 'compo'];
  const types = ['interrogation', 'interrogation', 'devoir', 'composition'];
  assessmentIds.forEach((id, index) => {
    operations.push(op('assessment', id, {
      course_id: 'co1', period_id: 'p1', type: types[index], label: `Éval ${id}`, max_score: 20,
    }));
  });
  for (let i = 1; i <= 60; i += 1) {
    const studentId = `s${String(i).padStart(2, '0')}`;
    operations.push(op('student', studentId, {
      class_id: 'cl1', last_name: `Nom${String(i).padStart(2, '0')}`, first_names: 'Élève', sex: i % 2 ? 'F' : 'M',
    }));
  }
  assessmentIds.forEach((assessmentId, aIndex) => {
    for (let i = 1; i <= 60; i += 1) {
      const studentId = `s${String(i).padStart(2, '0')}`;
      const value = String((((i * 7 + aIndex * 3) % 140) / 10).toFixed(2).replace('.', ','));
      operations.push(op('grade', `${assessmentId}::${studentId}`, {
        assessment_id: assessmentId, student_id: studentId, value, status: 'present',
      }));
    }
  });
  return operations;
}

async function pushBatches(base, token, operations) {
  const results = [];
  for (let index = 0; index < operations.length; index += 50) {
    const batch = operations.slice(index, index + 50);
    const response = await request(base, '/api/v1/sync/push', {
      method: 'POST', token, body: { operations: batch },
    });
    assert.equal(response.status, 200);
    results.push(...response.json.results);
  }
  return results;
}

async function pullAll(base, token) {
  const changes = [];
  let cursor = 0;
  let calls = 0;
  for (;;) {
    const response = await request(base, `/api/v1/sync/pull?cursor=${cursor}&limit=100`, { token });
    assert.equal(response.status, 200);
    changes.push(...response.json.changes);
    calls += 1;
    if (!response.json.has_more || response.json.next_cursor === cursor) break;
    cursor = response.json.next_cursor;
  }
  return { changes, calls };
}

test('pré-contrôle 60 élèves : push idempotent, pull paginé et isolation', async (t) => {
  const { server, base } = await startServer();
  t.after(() => server.close());

  const start = Date.now();
  const reg = await request(base, '/api/v1/auth/register', {
    method: 'POST', body: { email: 'scale60@example.com', password: 'password123', name: 'Prof 60' },
  });
  assert.equal(reg.status, 201);
  const other = await request(base, '/api/v1/auth/register', {
    method: 'POST', body: { email: 'other60@example.com', password: 'password123', name: 'Autre' },
  });
  assert.equal(other.status, 201);
  const token = reg.json.access_token;

  const operations = buildOperations();
  assert.equal(operations.length, 309); // 5 org + 4 évaluations + 60 élèves + 240 notes

  const first = await pushBatches(base, token, operations);
  const firstMs = Date.now() - start;
  assert.equal(first.length, 309);
  assert.ok(first.every((result) => result.status === 'applied'), JSON.stringify(first.find((r) => r.status !== 'applied')));

  // Re-push identique : aucun doublon, aucun conflit, mêmes versions.
  const again = await pushBatches(base, token, operations);
  assert.ok(again.every((result) => result.status === 'applied'));

  const { changes, calls } = await pullAll(base, token);
  assert.ok(calls >= 3, 'le pull doit être paginé');
  assert.equal(changes.length, 309);
  const ids = changes.map((change) => `${change.entity}:${change.data.id}`);
  assert.equal(new Set(ids).size, 309, 'aucun doublon');
  assert.equal(changes.filter((change) => change.entity === 'student').length, 60);
  assert.equal(changes.filter((change) => change.entity === 'grade').length, 240);
  assert.ok(changes.every((change) => change.data.teacher_id === reg.json.teacher.id));

  const isolated = await pullAll(base, other.json.access_token);
  assert.equal(isolated.changes.length, 0);
  console.log(`[pré-contrôle 60] sync : 309 opérations en ${firstMs} ms, ${calls} pages de pull`);
});
