import { useLiveQuery } from 'dexie-react-hooks';
import { getRepositories } from '../db/repositories.js';

const EMPTY = {
  schoolYears: [],
  periods: [],
  classes: [],
  subjects: [],
  courses: [],
  students: [],
  assessments: [],
  grades: [],
};

/** Toutes les lectures passent par Dexie ; aucun appel réseau. */
export function useLocalData() {
  const repos = getRepositories();
  const data = useLiveQuery(
    async () => ({
      schoolYears: await repos.school_year.list(),
      periods: await repos.period.list(),
      classes: await repos.class_group.list(),
      subjects: await repos.subject.list(),
      courses: await repos.course.list(),
      students: await repos.student.list(),
      assessments: await repos.assessment.list(),
      grades: await repos.grade.list(),
    }),
    [repos],
    EMPTY,
  );
  return { repos, ...(data ?? EMPTY) };
}
