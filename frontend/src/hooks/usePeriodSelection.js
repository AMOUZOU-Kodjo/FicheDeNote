import { useLocalProfile } from './useLocalProfile.js';

/** Sélection partagée classe / cours / période, mémorisée dans le profil local. */
export function usePeriodSelection({ classes, schoolYears, periods, subjects, courses }) {
  const [profile, updateProfile] = useLocalProfile();
  const saved = profile.lastSaisie ?? {};

  const classId = classes.some((item) => item.id === saved.classId) ? saved.classId : classes[0]?.id;
  const classGroup = classes.find((item) => item.id === classId);
  const year = schoolYears.find((item) => item.id === classGroup?.year_id);
  const yearPeriods = periods.filter((item) => item.year_id === year?.id).sort((a, b) => a.order - b.order);
  const classCourses = courses.filter((item) => item.class_id === classId);
  const courseId = classCourses.some((item) => item.id === saved.courseId) ? saved.courseId : classCourses[0]?.id;
  const periodId = yearPeriods.some((item) => item.id === saved.periodId) ? saved.periodId : yearPeriods[0]?.id;

  return {
    classGroup,
    year,
    yearPeriods,
    classCourses,
    classId,
    courseId,
    periodId,
    course: classCourses.find((item) => item.id === courseId),
    period: yearPeriods.find((item) => item.id === periodId),
    subject: subjects.find((item) => item.id === classCourses.find((c) => c.id === courseId)?.subject_id),
    select: (patch) => updateProfile({ lastSaisie: { ...saved, ...patch } }),
  };
}
