import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, ClipboardList, GraduationCap, School } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';

export function DashboardPage() {
  const { classes, students, courses, assessments } = useLocalData();
  const [profile] = useLocalProfile();
  const navigate = useNavigate();
  const last = profile.lastSaisie;

  const resumeCourse = courses.find((course) => course.id === last?.courseId);
  const resumeParams = resumeCourse
    ? `?course=${resumeCourse.id}${last.periodId ? `&period=${last.periodId}` : ''}`
    : '';

  return (
    <>
      <PageHeader
        title={profile.name ? `Bonjour ${profile.name}` : 'Tableau de bord'}
        subtitle="Toutes vos données restent sur cet appareil, même sans réseau."
      />

      {classes.length === 0 ? (
        <EmptyState
          icon={School}
          title="Créez votre première classe"
          description="Ajoutez une année scolaire, une classe et une matière pour commencer à saisir les notes."
          actionLabel="Créer ma première classe"
          onAction={() => navigate('/classes')}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Classes" value={classes.length} />
            <StatCard label="Élèves" value={students.length} />
            <StatCard label="Cours" value={courses.length} />
            <StatCard label="Évaluations" value={assessments.length} />
          </div>

          <Card title="Accès rapide" className="mt-6">
            <div className="flex flex-wrap justify-center gap-3 sm:justify-start">
              {resumeCourse && (
                <Button onClick={() => navigate(`/grades${resumeParams}`)}>
                  <ClipboardList className="size-5" aria-hidden="true" />
                  Reprendre la dernière saisie
                </Button>
              )}
              <Button variant="outline" onClick={() => navigate('/grades')}>
                Saisir des notes
              </Button>
              <Button variant="outline" onClick={() => navigate('/results')}>
                Consulter les résultats
              </Button>
            </div>
          </Card>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Card title="Organisation">
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <School className="size-4 text-primary" aria-hidden="true" /> {classes.length} classe(s)
                </li>
                <li className="flex items-center gap-2">
                  <GraduationCap className="size-4 text-primary" aria-hidden="true" /> {students.length} élève(s)
                </li>
                <li className="flex items-center gap-2">
                  <BookOpen className="size-4 text-primary" aria-hidden="true" /> {courses.length} cours configuré(s)
                </li>
              </ul>
              <div className="mt-3 flex flex-wrap justify-center gap-4 sm:justify-start">
                <Link to="/classes" className="link link-primary text-sm">
                  Gérer les classes et matières
                </Link>
                <Link to="/eleves" className="link link-primary text-sm">
                  Gérer les élèves
                </Link>
              </div>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
