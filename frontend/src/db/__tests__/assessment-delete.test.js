import { afterEach, describe, expect, it } from 'vitest';
import { computePeriodSheet } from '../../domain/index.js';
import { createDatabase } from '../database.js';
import { createRepositories } from '../repositories.js';

const opened = [];
function openDb(id) {
  const db = createDatabase(id);
  opened.push(db);
  return db;
}

afterEach(async () => {
  for (const db of opened.splice(0)) await db.delete();
});

describe('suppression logique d’une évaluation', () => {
  it('exclut ses notes du calcul puis les restaure avec l’évaluation', async () => {
    const db = openDb('teacher-assessment-delete');
    const repos = createRepositories(db);
    const course = await repos.course.save({ id: 'c1', class_id: 'cl1', subject_id: 'su1', coefficient: 4 });
    const period = await repos.period.save({ id: 'p1', year_id: 'y1', order: 1 });
    const student = await repos.student.save({ id: 's1', class_id: 'cl1', last_name: 'Doe', first_names: 'Jean' });
    const a1 = await repos.assessment.save({ id: 'a1', course_id: 'c1', period_id: 'p1', type: 'interrogation', max_score: 20 });
    const a2 = await repos.assessment.save({ id: 'a2', course_id: 'c1', period_id: 'p1', type: 'devoir', max_score: 20 });
    await repos.saveGrade({ assessment_id: a1.id, student_id: student.id, value: '18' });
    await repos.saveGrade({ assessment_id: a2.id, student_id: student.id, value: '10' });

    const sheet = () => computePeriodSheet({
      course,
      period,
      students: [student],
      assessments: classAssessments,
      grades: activeGrades,
    });
    let classAssessments = await repos.assessment.list();
    let activeGrades = await repos.grade.list();
    expect(sheet().rows[0].categories.interrogation).toBe(18);

    const deleted = await repos.assessment.remove(a1.id);
    classAssessments = await repos.assessment.list();
    activeGrades = await repos.grade.list();
    expect(classAssessments.map((a) => a.id)).toEqual(['a2']);
    expect(activeGrades).toHaveLength(2); // notes conservées en archive locale
    expect(sheet().rows[0].categories.interrogation).toBeNull();
    expect(sheet().rows[0].moyenne).toBe(10);

    await repos.assessment.save({ ...deleted, deleted_at: null });
    classAssessments = await repos.assessment.list();
    expect(classAssessments.map((a) => a.id).sort()).toEqual(['a1', 'a2']);
    expect(sheet().rows[0].categories.interrogation).toBe(18);
  });

  it('refuse la suppression si la période est clôturée', async () => {
    const db = openDb('teacher-assessment-delete-closed');
    const repos = createRepositories(db);
    const a1 = await repos.assessment.save({ id: 'a1', course_id: 'c1', period_id: 'p1', type: 'interrogation', max_score: 20 });
    await repos.period.save({ id: 'p1', year_id: 'y1', order: 1, status: 'closed' });
    await expect(repos.assessment.remove(a1.id)).rejects.toThrow('period_closed');
    expect((await repos.assessment.list()).map((a) => a.id)).toEqual(['a1']);
  });
});
