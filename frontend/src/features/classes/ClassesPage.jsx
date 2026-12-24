import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader.jsx';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';
import { ClassManager } from './ClassManager.jsx';
import { CourseManager } from './CourseManager.jsx';
import { SchoolYearManager } from './SchoolYearManager.jsx';

export function ClassesPage() {
  const navigate = useNavigate();
  const { repos, schoolYears, periods, classes, students, subjects, courses } = useLocalData();
  const [profile, updateProfile] = useLocalProfile();

  function manageStudents(classId) {
    updateProfile({ lastSelection: { ...profile.lastSelection, classId } });
    navigate('/eleves');
  }

  return (
    <>
      <PageHeader
        title="Classes et matières"
        subtitle="Organisez vos années scolaires, périodes, classes et coefficients."
      />
      <div className="space-y-6">
        <SchoolYearManager schoolYears={schoolYears} periods={periods} repos={repos} />
        <ClassManager schoolYears={schoolYears} classes={classes} students={students} repos={repos} onManageStudents={manageStudents} />
        <CourseManager classes={classes} subjects={subjects} courses={courses} repos={repos} />
      </div>
    </>
  );
}
