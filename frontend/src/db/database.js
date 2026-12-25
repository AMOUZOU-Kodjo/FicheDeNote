import Dexie from 'dexie';

export const ENTITY_TABLES = Object.freeze([
  'school_year',
  'period',
  'class_group',
  'subject',
  'course',
  'student',
  'assessment',
  'grade',
  'template',
]);

/** Une base Dexie par enseignant sur l'appareil ; schéma versionné pour les migrations futures. */
export function createDatabase(teacherId) {
  const db = new Dexie(`carnet-notes-${teacherId}`);
  db.version(1).stores({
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
  // Migration v2 : index sur le nom du modèle (les données v1 sont conservées telles quelles).
  db.version(2).stores({
    template: 'id, teacher_id, name',
  });
  // Migration v3 : suivi des conflits de synchronisation (les données existantes sont conservées).
  db.version(3).stores({
    outbox: '++op_seq, op_id, entity, entity_id, status, created_at',
    conflicts: 'id, op_id, entity, entity_id, status, created_at',
    meta: 'key',
  });
  db.teacherId = teacherId;
  return db;
}
