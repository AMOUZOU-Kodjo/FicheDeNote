export const COURSE = {
  id: 'course-math',
  class_id: 'class-1',
  subject_id: 'subject-math',
  coefficient: 4,
  formula: 'default',
};

export const PERIOD = {
  id: 'period-1',
  order: 1,
  weight: 1,
  status: 'open',
};

export function makeStudent(id, last_name, first_names = 'A', extra = {}) {
  return {
    id,
    class_id: COURSE.class_id,
    last_name,
    first_names,
    sex: 'M',
    ...extra,
  };
}

export function makeAssessment(id, type, extra = {}) {
  return {
    id,
    course_id: COURSE.id,
    period_id: PERIOD.id,
    type,
    label: id,
    date: '2026-01-01',
    max_score: 20,
    ...extra,
  };
}

export function makeGrade(assessment_id, student_id, value = null, status = 'present') {
  return { assessment_id, student_id, value, status };
}
