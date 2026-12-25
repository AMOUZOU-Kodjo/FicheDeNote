import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Check, ClipboardPenLine, GraduationCap, School } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';
import { ClassManager } from './ClassManager.jsx';
import { CourseManager } from './CourseManager.jsx';
import { PeriodManager } from './PeriodManager.jsx';
import { SchoolYearManager } from './SchoolYearManager.jsx';

export function ClassesPage() {
  const navigate = useNavigate();
  const { repos, schoolYears, periods, classes, students, subjects, courses } = useLocalData();
  const [profile, updateProfile] = useLocalProfile();
  const [selectedYearId, setSelectedYearId] = useState(null);

  const sortedYears = [...schoolYears].sort((a, b) => b.label.localeCompare(a.label, 'fr'));
  const activeYear = sortedYears.find((year) => year.id === selectedYearId) ?? sortedYears[0] ?? null;
  const yearPeriods = periods.filter((period) => period.year_id === activeYear?.id).sort((a, b) => a.order - b.order);
  const yearClasses = classes.filter((classGroup) => classGroup.year_id === activeYear?.id);
  const yearClassIds = new Set(yearClasses.map((classGroup) => classGroup.id));
  const yearStudents = students.filter((student) => yearClassIds.has(student.class_id));
  const yearCourses = courses.filter((course) => yearClassIds.has(course.class_id));

  function manageStudents(classId) {
    updateProfile({ lastSelection: { ...profile.lastSelection, classId } });
    navigate('/eleves');
  }

  function openSaisie(classId) {
    const course = yearCourses.find((item) => item.class_id === classId);
    updateProfile({ lastSaisie: { ...(profile.lastSaisie ?? {}), classId, courseId: course?.id } });
    navigate(course ? `/grades?course=${course.id}` : '/grades');
  }

  const steps = [
    { label: 'Année scolaire', done: Boolean(activeYear), hint: 'Créez une année' },
    { label: 'Périodes', done: yearPeriods.length > 0, hint: 'Ajoutez au moins une période' },
    { label: 'Classes', done: yearClasses.length > 0, hint: 'Créez une classe' },
    { label: 'Matières et cours', done: subjects.length > 0 && yearCourses.length > 0, hint: 'Configurez les coefficients' },
  ];
  const allDone = steps.every((step) => step.done);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-base-content">Classes et matières</h1>
          <p className="mt-1 text-sm text-base-content/70">
            Organisez vos années, périodes, classes et coefficients avant de saisir les notes.
          </p>
        </div>
        {activeYear && (
          <Button onClick={() => navigate('/grades')}>
            <ClipboardPenLine className="size-4" aria-hidden="true" />
            Saisir des notes
          </Button>
        )}
      </div>

      <div className="space-y-6">
        <SchoolYearManager
          schoolYears={sortedYears}
          classes={classes}
          activeYear={activeYear}
          onSelectYear={setSelectedYearId}
          repos={repos}
        />

        {activeYear && (
          <>
            {!allDone && (
              <section className="rounded-box border border-primary/25 bg-primary/5 p-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-primary">Étapes de configuration</p>
                <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {steps.map((step, index) => (
                    <li key={step.label} className="flex items-center gap-2 rounded-field border border-base-300 bg-base-100 px-3 py-2 text-sm">
                      <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        step.done ? 'bg-success text-success-content' : 'bg-base-200 text-base-content/70'
                      }`}>
                        {step.done ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
                      </span>
                      <span className="min-w-0">
                        <span className={`block truncate font-semibold ${step.done ? 'text-base-content' : 'text-primary'}`}>
                          {step.label}
                        </span>
                        {!step.done && <span className="block truncate text-xs text-base-content/70">{step.hint}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Périodes" value={yearPeriods.length} icon={CalendarDays} />
              <StatCard label="Classes" value={yearClasses.length} icon={School} />
              <StatCard label="Élèves" value={yearStudents.length} icon={GraduationCap} />
              <StatCard label="Cours" value={yearCourses.length} icon={ClipboardPenLine} />
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <PeriodManager activeYear={activeYear} periods={yearPeriods} repos={repos} />
              <ClassManager
                activeYear={activeYear}
                classes={yearClasses}
                students={yearStudents}
                courses={yearCourses}
                repos={repos}
                onManageStudents={manageStudents}
                onOpenSaisie={openSaisie}
              />
            </div>

            <CourseManager
              activeYear={activeYear}
              classes={yearClasses}
              subjects={subjects}
              courses={yearCourses}
              repos={repos}
            />
          </>
        )}
      </div>
    </>
  );
}
