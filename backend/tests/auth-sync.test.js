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
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;
  return { server, db, base };
}

async function request(base, path, { method = 'GET', body, token, cookie } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  const setCookie = res.headers.get('set-cookie');
  return { status: res.status, json, setCookie, headers: res.headers };
}

function cookiePair(setCookie) {
  return setCookie ? setCookie.split(';')[0] : '';
}

async function register(base, email, name = 'Prof') {
  return request(base, '/api/v1/auth/register', { method: 'POST', body: { email, password: 'password123', name } });
}

test('register/login/refresh/logout flow', async (t) => {
  const { server, base } = await startServer();
  t.after(() => server.close());

  const reg = await register(base, 'a@example.com', 'Alice');
  assert.equal(reg.status, 201);
  assert.equal(reg.json.teacher.email, 'a@example.com');
  assert.ok(reg.json.access_token);
  assert.match(reg.setCookie ?? '', /refresh_token=/);

  const login = await request(base, '/api/v1/auth/login', { method: 'POST', body: { email: 'a@example.com', password: 'password123' } });
  assert.equal(login.status, 200);
  assert.equal(login.json.teacher.id, reg.json.teacher.id);

  const refreshed = await request(base, '/api/v1/auth/refresh', { method: 'POST', cookie: cookiePair(login.setCookie) });
  assert.equal(refreshed.status, 200);
  assert.ok(refreshed.json.access_token);
  assert.equal(refreshed.json.teacher.id, reg.json.teacher.id);

  const logout = await request(base, '/api/v1/auth/logout', { method: 'POST', cookie: cookiePair(refreshed.setCookie ?? login.setCookie) });
  assert.equal(logout.status, 200);

  const refreshAfterLogout = await request(base, '/api/v1/auth/refresh', { method: 'POST', cookie: cookiePair(refreshed.setCookie ?? login.setCookie) });
  assert.equal(refreshAfterLogout.status, 401);
});

test('forgot/reset password resets credentials and revokes refresh sessions', async (t) => {
  const { server, base } = await startServer();
  t.after(() => server.close());

  const reg = await register(base, 'reset@example.com');
  const forgot = await request(base, '/api/v1/auth/forgot-password', { method: 'POST', body: { email: 'reset@example.com' } });
  assert.equal(forgot.status, 200);
  assert.ok(forgot.json.reset_token);

  const reset = await request(base, '/api/v1/auth/reset-password', { method: 'POST', body: { token: forgot.json.reset_token, password: 'newpassword123' } });
  assert.equal(reset.status, 200);

  const oldRefresh = await request(base, '/api/v1/auth/refresh', { method: 'POST', cookie: cookiePair(reg.setCookie) });
  assert.equal(oldRefresh.status, 401);

  const badLogin = await request(base, '/api/v1/auth/login', { method: 'POST', body: { email: 'reset@example.com', password: 'password123' } });
  assert.equal(badLogin.status, 401);
  const goodLogin = await request(base, '/api/v1/auth/login', { method: 'POST', body: { email: 'reset@example.com', password: 'newpassword123' } });
  assert.equal(goodLogin.status, 200);
});

test('sync push is idempotent and isolated between teachers', async (t) => {
  const { server, base } = await startServer();
  t.after(() => server.close());

  const a = await register(base, 'teacher-a@example.com', 'A');
  const b = await register(base, 'teacher-b@example.com', 'B');

  const op = {
    op_id: 'op-1',
    entity: 'subject',
    id: 'subj-1',
    base_version: null,
    data: { id: 'subj-1', name: 'Maths', deleted_at: null },
  };
  const pushA = await request(base, '/api/v1/sync/push', { method: 'POST', token: a.json.access_token, body: { operations: [op] } });
  assert.equal(pushA.status, 200);
  assert.equal(pushA.json.results[0].status, 'applied');
  assert.equal(pushA.json.results[0].version, 1);

  const pushAgain = await request(base, '/api/v1/sync/push', { method: 'POST', token: a.json.access_token, body: { operations: [op] } });
  assert.equal(pushAgain.status, 200);
  assert.equal(pushAgain.json.results[0].status, 'applied');
  assert.equal(pushAgain.json.results[0].version, 1);

  const pullA = await request(base, '/api/v1/sync/pull?cursor=0', { token: a.json.access_token });
  assert.equal(pullA.status, 200);
  assert.equal(pullA.json.changes.length, 1);
  assert.equal(pullA.json.changes[0].data.name, 'Maths');
  assert.equal(pullA.json.changes[0].data.teacher_id, a.json.teacher.id);

  const pullB = await request(base, '/api/v1/sync/pull?cursor=0', { token: b.json.access_token });
  assert.equal(pullB.status, 200);
  assert.deepEqual(pullB.json.changes, []);

  // Same id in B's namespace is B's own record; it must not expose or modify A's data.
  const pushB = await request(base, '/api/v1/sync/push', { method: 'POST', token: b.json.access_token, body: { operations: [{ ...op, op_id: 'op-2', data: { id: 'subj-1', name: 'Maths B', deleted_at: null } }] } });
  assert.equal(pushB.status, 200);
  assert.equal(pushB.json.results[0].status, 'applied');

  const pullAAfter = await request(base, '/api/v1/sync/pull?cursor=0', { token: a.json.access_token });
  assert.equal(pullAAfter.json.changes.length, 1);
  assert.equal(pullAAfter.json.changes[0].data.name, 'Maths');
  assert.equal(pullAAfter.json.changes[0].data.teacher_id, a.json.teacher.id);
});

test('push rejects foreign ownership reference', async (t) => {
  const { server, base } = await startServer();
  t.after(() => server.close());
  const a = await register(base, 'own-a@example.com');
  const b = await register(base, 'own-b@example.com');

  await request(base, '/api/v1/sync/push', { method: 'POST', token: a.json.access_token, body: { operations: [{ op_id: 'op-a1', entity: 'class_group', id: 'class-a', base_version: null, data: { id: 'class-a', name: '6e A' } }] } });
  const bad = await request(base, '/api/v1/sync/push', { method: 'POST', token: b.json.access_token, body: { operations: [{ op_id: 'op-b1', entity: 'student', id: 'stu-b', base_version: null, data: { id: 'stu-b', class_id: 'class-a', last_name: 'X', first_names: 'Y' } }] } });
  assert.equal(bad.status, 200);
  assert.equal(bad.json.results[0].status, 'rejected');
  assert.equal(bad.json.results[0].reason, 'foreign_owner_mismatch');
});

test('push rejects changes on a closed period but allows reopening', async (t) => {
  const { server, base } = await startServer();
  t.after(() => server.close());
  const a = await register(base, 'close@example.com');
  const token = a.json.access_token;

  const setup = [
    { op_id: 'y1', entity: 'school_year', id: 'y1', base_version: null, data: { id: 'y1', label: '2026-2027' } },
    { op_id: 'p1', entity: 'period', id: 'p1', base_version: null, data: { id: 'p1', year_id: 'y1', order: 1, weight: 1, status: 'open' } },
    { op_id: 'c1', entity: 'class_group', id: 'c1', base_version: null, data: { id: 'c1', year_id: 'y1', name: '6e A' } },
    { op_id: 's1', entity: 'subject', id: 's1', base_version: null, data: { id: 's1', name: 'Maths' } },
    { op_id: 'co1', entity: 'course', id: 'co1', base_version: null, data: { id: 'co1', class_id: 'c1', subject_id: 's1', coefficient: 1, formula: 'default' } },
    { op_id: 'st1', entity: 'student', id: 'st1', base_version: null, data: { id: 'st1', class_id: 'c1', last_name: 'A', first_names: 'B' } },
    { op_id: 'as1', entity: 'assessment', id: 'as1', base_version: null, data: { id: 'as1', course_id: 'co1', period_id: 'p1', type: 'interrogation', label: 'I1', max_score: 20 } },
    { op_id: 'g1', entity: 'grade', id: 'g1', base_version: null, data: { id: 'g1', assessment_id: 'as1', student_id: 'st1', value: 12, status: 'present' } },
  ];
  const ok = await request(base, '/api/v1/sync/push', { method: 'POST', token, body: { operations: setup } });
  assert.equal(ok.status, 200);
  assert.ok(ok.json.results.every((r) => r.status === 'applied'));

  const close = await request(base, '/api/v1/sync/push', { method: 'POST', token, body: { operations: [
    { op_id: 'p1-close', entity: 'period', id: 'p1', base_version: 1, data: { id: 'p1', year_id: 'y1', order: 1, weight: 1, status: 'closed', closed_at: '2026-01-01T00:00:00.000Z', snapshot: { version: 1 } } },
  ] } });
  assert.equal(close.json.results[0].status, 'applied');

  const blockedGrade = await request(base, '/api/v1/sync/push', { method: 'POST', token, body: { operations: [
    { op_id: 'g1-edit', entity: 'grade', id: 'g1', base_version: 1, data: { id: 'g1', assessment_id: 'as1', student_id: 'st1', value: 15, status: 'present' } },
  ] } });
  assert.equal(blockedGrade.json.results[0].status, 'rejected');
  assert.equal(blockedGrade.json.results[0].reason, 'period_closed');

  const blockedAssessment = await request(base, '/api/v1/sync/push', { method: 'POST', token, body: { operations: [
    { op_id: 'as2', entity: 'assessment', id: 'as2', base_version: null, data: { id: 'as2', course_id: 'co1', period_id: 'p1', type: 'devoir', label: 'D1', max_score: 20 } },
  ] } });
  assert.equal(blockedAssessment.json.results[0].status, 'rejected');
  assert.equal(blockedAssessment.json.results[0].reason, 'period_closed');

  const reopen = await request(base, '/api/v1/sync/push', { method: 'POST', token, body: { operations: [
    { op_id: 'p1-reopen', entity: 'period', id: 'p1', base_version: 2, data: { id: 'p1', year_id: 'y1', order: 1, weight: 1, status: 'open' } },
  ] } });
  assert.equal(reopen.json.results[0].status, 'applied');
});
