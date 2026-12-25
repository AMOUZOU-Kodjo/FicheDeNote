import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardPenLine,
  FileText,
  GraduationCap,
  PenLine,
  School,
  Settings,
} from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { useLocalData } from '../../hooks/useLocalData.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';

const QUICK_ACTIONS = [
  { to: '/grades', label: 'Saisir des notes', hint: 'Grille hors ligne, enregistrement immédiat', icon: PenLine, primary: true },
  { to: '/results', label: 'Consulter les résultats', hint: 'Moyennes, rangs, appréciations et statistiques', icon: BarChart3 },
  { to: '/documents', label: 'Générer des documents', hint: 'Fiches PDF, relevés et sauvegardes', icon: FileText },
  { to: '/classes', label: 'Classes et matières', hint: 'Années scolaires, cours et coefficients', icon: School },
];

export function DashboardPage() {
  const { classes, students, courses, subjects, assessments, periods } = useLocalData();
  const [profile] = useLocalProfile();
  const navigate = useNavigate();
  const last = profile.lastSaisie;

  const resumeCourse = courses.find((course) => course.id === last?.courseId);
  const resumeSubject = subjects.find((subject) => subject.id === resumeCourse?.subject_id);
  const resumeClass = classes.find((classGroup) => classGroup.id === resumeCourse?.class_id);
  const resumePeriod = periods.find((period) => period.id === last?.periodId);
  const resumeParams = resumeCourse
    ? `?course=${resumeCourse.id}${last.periodId ? `&period=${last.periodId}` : ''}`
    : '';

  return (
    <>
      <PageHeader
        title={profile.name ? `Bonjour ${profile.name}` : 'Tableau de bord'}
        subtitle={profile.establishment
          ? `${profile.establishment} · Toutes vos données restent sur cet appareil, même sans réseau.`
          : 'Toutes vos données restent sur cet appareil, même sans réseau.'}
        actions={
          <Button onClick={() => navigate('/grades')}>
            <PenLine className="size-4" aria-hidden="true" />
            Saisir des notes
          </Button>
        }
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
        <div className="space-y-6">
          {resumeCourse && (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-box border border-primary/25 bg-primary/5 p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-field bg-primary text-primary-content">
                  <ClipboardPenLine className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">Reprendre où vous en étiez</p>
                  <p className="mt-0.5 text-lg font-bold text-base-content">
                    {[resumeClass?.name, resumeSubject?.name].filter(Boolean).join(' · ') || 'Dernier cours'}
                    {resumePeriod ? ` · Période ${resumePeriod.order}` : ''}
                  </p>
                  <p className="mt-0.5 text-sm text-base-content/70">Retrouvez votre dernière grille de saisie en un clic.</p>
                </div>
              </div>
              <Button onClick={() => navigate(`/grades${resumeParams}`)}>
                Reprendre la saisie
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </section>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Classes" value={classes.length} icon={School} hint="configurées" />
            <StatCard label="Élèves" value={students.length} icon={GraduationCap} hint="enregistrés" />
            <StatCard label="Cours" value={courses.length} icon={BookOpen} hint="avec coefficient" />
            <StatCard label="Évaluations" value={assessments.length} icon={ClipboardPenLine} hint="créées" />
          </div>

          <Card title="Accès rapide" description="Toutes les opérations essentielles, à portée de clic.">
            <div className="grid gap-3 sm:grid-cols-2">
              {QUICK_ACTIONS.map(({ to, label, hint, icon: Icon, primary }) => (
                <Button
                  key={to}
                  size="lg"
                  variant={primary ? 'primary' : 'outline'}
                  onClick={() => navigate(to)}
                  className="h-auto min-h-20 justify-start rounded-box border-base-300 px-4 py-3 text-left shadow-sm hover:border-primary/40 hover:bg-primary/5"
                >
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-field ${primary ? 'bg-primary-content/15' : 'bg-primary/10 text-primary'}`}>
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">{label}</span>
                    <span className={`block text-xs font-normal ${primary ? 'text-primary-content/80' : 'text-base-content/60'}`}>
                      {hint}
                    </span>
                  </span>
                  <ArrowRight className="ml-auto size-4 shrink-0 opacity-70" aria-hidden="true" />
                </Button>
              ))}
            </div>
          </Card>

          <Card title="Organisation" description="Gérez les éléments de votre carnet et les réglages de l’appareil.">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate('/eleves')}>
                <GraduationCap className="size-4" aria-hidden="true" />
                Gérer les élèves
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate('/classes')}>
                <School className="size-4" aria-hidden="true" />
                Gérer les classes et matières
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('/settings')}>
                <Settings className="size-4" aria-hidden="true" />
                Paramètres
              </Button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
