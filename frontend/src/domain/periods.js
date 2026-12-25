import { DEFAULT_FORMULA } from './constants.js';
import { computePeriodSheet } from './results.js';

export function isPeriodClosed(period) {
  return period?.status === 'closed';
}

export function periodLockMessage(period) {
  const label = period?.order != null ? `Période ${period.order}` : 'Cette période';
  return `${label} est clôturée. Rouvrez-la pour modifier les notes ou les évaluations.`;
}

/** Construit le snapshot figé d'une période (formule + résultats par cours). */
export function buildPeriodSnapshot({
  period,
  template = null,
  courses = [],
  classes = [],
  subjects = [],
  students = [],
  assessments = [],
  grades = [],
}) {
  const coursesById = new Map(courses.map((course) => [course.id, course]));
  const classesById = new Map(classes.map((item) => [item.id, item]));
  const subjectsById = new Map(subjects.map((item) => [item.id, item]));
  const snapshotCourses = {};

  for (const course of courses) {
    const classGroup = classesById.get(course.class_id);
    const subject = subjectsById.get(course.subject_id);
    const classStudents = students.filter((student) => student.class_id === course.class_id);
    const courseAssessments = assessments.filter(
      (assessment) => assessment.course_id === course.id && assessment.period_id === period.id,
    );
    const sheet = computePeriodSheet({
      course,
      period,
      students: classStudents,
      assessments: courseAssessments,
      grades,
    });
    snapshotCourses[course.id] = {
      course_id: course.id,
      class_id: course.class_id,
      class_name: classGroup?.name ?? '',
      subject_id: course.subject_id,
      subject_name: subject?.name ?? '',
      formula: course.formula ?? DEFAULT_FORMULA,
      coefficient: course.coefficient ?? 1,
      assessments: courseAssessments.map((a) => ({
        id: a.id,
        type: a.type,
        label: a.label,
        date: a.date ?? null,
        max_score: a.max_score,
      })),
      sheet,
    };
  }
  // Ensure deterministic key presence only for relevant courses; keep as object.
  void coursesById;
  return {
    version: 1,
    closed_at: new Date().toISOString(),
    template,
    courses: snapshotCourses,
  };
}

export function getSnapshotCourse(period, courseId) {
  const snapshot = period?.snapshot;
  if (!snapshot || snapshot.version !== 1) return null;
  return snapshot.courses?.[courseId] ?? null;
}

/** Fiche de période : utilise le snapshot si la période est clôturée. */
export function resolvePeriodSheet({ period, courseId, liveSheet }) {
  if (!isPeriodClosed(period)) return { sheet: liveSheet, source: 'live', snapshotCourse: null };
  const snapshotCourse = getSnapshotCourse(period, courseId);
  if (snapshotCourse?.sheet) return { sheet: snapshotCourse.sheet, source: 'snapshot', snapshotCourse };
  // Période clôturée sans snapshot (ancienne donnée) : fallback calculé mais signalé.
  return { sheet: liveSheet, source: 'live_fallback', snapshotCourse: null };
}
