import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { GRADE_STATUSES, computePeriodSheet } from '../../domain/index.js';
import { createDatabase } from '../database.js';
import { createRepositories } from '../repositories.js';
import { gradeId } from '../uuid.js';

const opened = [];
function openDb(teacherId) {
  const db = createDatabase(teacherId);
  opened.push(db);
  return db;
}

afterEach(async () => {
  for (const db of opened.splice(0)) await db.delete();
});

describe('stockage local Dexie', () => {
  it('écrit l’entité et son opération outbox dans la même transaction', async () => {
    const db = openDb('teacher-m2-1');
    const repos = createRepositories(db);

    const student = await repos.student.save({ last_name: 'Doe', first_names: 'Jean', sex: 'M' });
    expect(student.id).toBeTruthy();
    expect(student.teacher_id).toBe('teacher-m2-1');
    expect(student.version).toBeNull();
    expect(student.updated_at).toBeTruthy();
    expect(student.deleted_at).toBeUndefined();

    const ops = await db.outbox.toArray();
    expect(ops).toHaveLength(1);
    expect(ops[0]).toMatchObject({
      entity: 'student',
      id: student.id,
      base_version: null,
      status: 'pending',
    });
    expect(ops[0].data.last_name).toBe('Doe');
    expect(await repos.pendingOutboxCount()).toBe(1);
  });

  it('annule l’écriture de l’entité si l’opération outbox échoue', async () => {
    const db = openDb('teacher-m2-atomic');
    const repos = createRepositories(db);
    const add = db.outbox.add.bind(db.outbox);
    db.outbox.add = async () => {
      throw new Error('panne outbox');
    };

    await expect(repos.student.save({ last_name: 'Doe' })).rejects.toThrow('panne outbox');
    db.outbox.add = add;
    expect(await repos.student.list()).toHaveLength(0);
  });

  it('supprime logiquement et conserve l’historique dans l’outbox', async () => {
    const db = openDb('teacher-m2-delete');
    const repos = createRepositories(db);
    const student = await repos.student.save({ last_name: 'Doe' });
    await repos.student.remove(student.id);

    expect(await repos.student.get(student.id)).toBeUndefined();
    expect((await repos.student.getRaw(student.id)).deleted_at).toBeTruthy();
    expect(await repos.pendingOutboxCount()).toBe(2);
  });

  it('déduit l’id d’une note du couple évaluation/élève (UUID v5)', async () => {
    const db = openDb('teacher-m2-grade');
    const repos = createRepositories(db);

    const g1 = await repos.saveGrade({ assessment_id: 'a1', student_id: 's1', value: 14 });
    const g2 = await repos.saveGrade({ assessment_id: 'a1', student_id: 's1', value: 16 });
    const g3 = await repos.saveGrade({ assessment_id: 'a1', student_id: 's2', value: 10 });

    expect(g1.id).toBe(await gradeId('a1', 's1'));
    expect(g1.id).toBe(g2.id);
    expect(g1.id).not.toBe(g3.id);
    expect(await repos.grade.list()).toHaveLength(2);
    expect((await repos.grade.get(g1.id)).value).toBe(16);
  });

  it('conserve les données après fermeture et réouverture, et alimente le moteur de calcul', async () => {
    const teacherId = 'teacher-m2-persist';
    const db = openDb(teacherId);
    const repos = createRepositories(db);

    const schoolYear = await repos.school_year.save({ label: '2026-2027', period_type: 'trimestre' });
    const period = await repos.period.save({ year_id: schoolYear.id, order: 1, weight: 1, status: 'open' });
    const classGroup = await repos.class_group.save({ year_id: schoolYear.id, name: '6e A' });
    const course = await repos.course.save({
      class_id: classGroup.id,
      subject_id: 'subject-math',
      coefficient: 4,
      formula: 'default',
    });
    const students = await Promise.all(
      ['A', 'B', 'C', 'D'].map((name) =>
        repos.student.save({ class_id: classGroup.id, last_name: name, first_names: name, sex: 'M' }),
      ),
    );
    const assessments = await Promise.all(
      [
        ['i1', 'interrogation'],
        ['i2', 'interrogation'],
        ['d1', 'devoir'],
        ['c1', 'composition'],
      ].map(([code, type]) =>
        repos.assessment.save({
          course_id: course.id,
          period_id: period.id,
          type,
          label: code,
          date: '2026-10-01',
          max_score: 20,
        }),
      ),
    );
    const byCode = Object.fromEntries(assessments.map((a) => [a.label, a]));
    const byName = Object.fromEntries(students.map((s) => [s.last_name, s]));
    const table = [
      ['A', 14, 16, 13, 15],
      ['B', 10, 12, 12, 10.5],
      ['C', 10, 12, 12, 10.5],
      ['D', 8, null, 9, 7],
    ];
    for (const [name, i1, i2, d1, c1] of table) {
      const studentId = byName[name].id;
      const entries = [
        ['i1', i1, 'present'],
        ['i2', i2, i2 === null ? GRADE_STATUSES.ABSENT_UNJUSTIFIED : 'present'],
        ['d1', d1, 'present'],
        ['c1', c1, 'present'],
      ];
      for (const [code, value, status] of entries) {
        await repos.saveGrade({ assessment_id: byCode[code].id, student_id: studentId, value, status });
      }
    }

    await db.close();

    const reopened = openDb(teacherId);
    const loaded = createRepositories(reopened);
    const loadedStudents = await loaded.student.listBy('class_id', classGroup.id);
    const loadedAssessments = await loaded.assessment.listBy('course_id', course.id);
    const loadedGrades = await loaded.grade.list();
    expect(loadedStudents).toHaveLength(4);
    expect(loadedGrades).toHaveLength(16);

    const sheet = computePeriodSheet({
      course,
      period,
      students: loadedStudents,
      assessments: loadedAssessments,
      grades: loadedGrades,
    });
    expect(
      sheet.rows.map(({ last_name, moyenne, total, rank, mention }) => [
        last_name, moyenne, total, rank, mention,
      ]),
    ).toEqual([
      ['A', 14.5, 58, 1, ''],
      ['B', 11, 44, 2, 'ex'],
      ['C', 11, 44, 2, 'ex'],
      ['D', 6.75, 27, 4, ''],
    ]);
    expect(await loaded.pendingOutboxCount()).toBe(28);
  });

  it('migre une base v1 vers v2 sans perdre les données existantes', async () => {
    const teacherId = 'teacher-m2-migration';
    const legacy = new Dexie(`carnet-notes-${teacherId}`);
    legacy.version(1).stores({
      school_year: 'id, teacher_id',
      period: 'id, year_id, teacher_id',
      class_group: 'id, year_id, teacher_id',
      subject: 'id, teacher_id',
      course: 'id, class_id, subject_id, teacher_id',
      student: 'id, class_id, teacher_id',
      assessment: 'id, course_id, period_id, teacher_id',
      grade: 'id, assessment_id, student_id, teacher_id, [assessment_id+student_id]',
      template: 'id, teacher_id',
      outbox: '++op_seq, op_id, entity, entity_id, status, created_at',
      meta: 'key',
    });
    await legacy.open();
    await legacy.table('student').put({ id: 's-legacy', teacher_id: teacherId, last_name: 'Awa' });
    await legacy.table('template').put({ id: 't-legacy', teacher_id: teacherId, name: 'defaut', settings: {} });
    await legacy.close();

    const upgraded = openDb(teacherId);
    const repos = createRepositories(upgraded);
    expect((await repos.student.get('s-legacy')).last_name).toBe('Awa');
    expect(await upgraded.template.where('name').equals('defaut').count()).toBe(1);
  });
});
