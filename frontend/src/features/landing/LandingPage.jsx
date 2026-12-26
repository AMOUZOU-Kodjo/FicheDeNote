import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  FileText,
  GraduationCap,
  PenLine,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { CookieConsentBanner } from '../../components/CookieConsentBanner.jsx';
import { Footer } from '../../layouts/Footer.jsx';
import { usePageMeta } from '../../hooks/usePageMeta.js';

const PROOF_ITEMS = [
  { icon: WifiOff, label: 'Fonctionne sans Internet' },
  { icon: ShieldCheck, label: 'Données gardées sur votre appareil' },
  { icon: FileText, label: 'PDF A4 portrait et Excel' },
];

const FEATURES = [
  {
    icon: PenLine,
    title: 'Saisie simple des notes',
    description: 'Créez vos évaluations, saisissez les notes, les absences et les dispenses. Chaque note est enregistrée immédiatement sur l’appareil.',
  },
  {
    icon: BarChart3,
    title: 'Moyennes et statistiques fiables',
    description: 'Moyennes, rangs, appréciations et statistiques sont calculés par un moteur unique, cohérent sur toutes les pages et documents.',
  },
  {
    icon: FileText,
    title: 'Fiches et documents prêts à imprimer',
    description: 'Générez des fiches de notes, récapitulatifs annuels, relevés individuels et rapports statistiques en PDF A4 portrait ou en Excel.',
  },
  {
    icon: WifiOff,
    title: 'Pensé pour le terrain',
    description: 'L’application continue de fonctionner hors connexion. Vos classes, élèves et notes restent disponibles sur votre appareil.',
  },
  {
    icon: BookOpenCheck,
    title: 'Organisation claire',
    description: 'Années scolaires, périodes, classes, matières, coefficients et clôture de période : tout est structuré pour suivre une classe du début à la fiche finale.',
  },
  {
    icon: GraduationCap,
    title: 'Conçu pour les enseignants',
    description: 'Une interface en français, lisible sur téléphone comme sur ordinateur, avec un seul objectif : vous faire gagner du temps en toute fiabilité.',
  },
];

const STEPS = [
  {
    number: '1',
    title: 'Créez votre classe',
    description: 'Ajoutez l’année scolaire, la période, la classe et les matières.',
  },
  {
    number: '2',
    title: 'Saisissez les notes',
    description: 'Enregistrez les évaluations et les notes, même sans connexion.',
  },
  {
    number: '3',
    title: 'Téléchargez vos documents',
    description: 'Obtenez vos fiches PDF A4 ou vos classeurs Excel, prêts à partager.',
  },
];

export function LandingPage() {
  usePageMeta('/');

  return (
    <div className="min-h-screen bg-base-200 text-base-content">
      <header className="border-b border-base-300 bg-base-100/95">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="inline-flex min-h-11 items-center gap-3 rounded-field px-1">
            <img
              src="/icons/icon.svg"
              alt=""
              width="40"
              height="40"
              className="size-10 shrink-0 rounded-field"
            />
            <span className="text-base font-bold text-base-content sm:text-lg">Carnet de notes</span>
          </Link>
          <Link
            to="/tableau-de-bord"
            className="inline-flex min-h-11 items-center gap-2 rounded-field px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
          >
            Ouvrir mon carnet
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main>
        <section className="border-b border-base-300 bg-base-100">
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Hors ligne · Données sur votre appareil
              </p>
              <h1 className="mt-5 max-w-3xl text-3xl font-bold leading-tight text-base-content sm:text-4xl lg:text-5xl">
                Le carnet de notes qui fonctionne même sans Internet
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-base-content/80 sm:text-lg">
                Saisissez vos notes, calculez les moyennes et générez vos fiches PDF ou Excel. Vos données restent sur votre appareil, prêtes quand vous en avez besoin.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link to="/tableau-de-bord" className="btn btn-primary min-h-11 rounded-field px-6">
                  Ouvrir mon carnet de notes
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <p className="text-sm text-base-content/70">Gratuit, sans installation compliquée.</p>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-3" aria-label="Points forts">
                {PROOF_ITEMS.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-2 text-sm text-base-content/80">
                    <span className="flex size-8 items-center justify-center rounded-field bg-success/10 text-success">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-box border border-base-300 bg-base-200/60 p-4 shadow-sm sm:p-6">
              <div className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3 border-b border-base-300 pb-4">
                  <div>
                    <p className="text-sm font-bold text-base-content">Aperçu du carnet</p>
                    <p className="text-xs text-base-content/70">Classe de 6e A · Mathématiques · Période 1</p>
                  </div>
                  <span className="badge badge-success badge-sm">Enregistré</span>
                </div>
                <div className="mt-4 space-y-3">
                  {[
                    { name: 'Afi Abalo', note: '14,50', tone: 'text-success' },
                    { name: 'Kossi Mensah', note: '12,00', tone: 'text-base-content' },
                    { name: 'Ama Dovi', note: '09,75', tone: 'text-warning' },
                  ].map((row) => (
                    <div key={row.name} className="flex items-center justify-between gap-3 rounded-field border border-base-300 bg-base-200/40 px-3 py-2.5">
                      <span className="text-sm font-medium text-base-content">{row.name}</span>
                      <span className={`text-sm font-bold tabular-nums ${row.tone}`}>{row.note} / 20</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-field bg-primary/5 p-3">
                    <p className="text-xs text-base-content/70">Moyenne de classe</p>
                    <p className="mt-1 text-lg font-bold text-primary">12,08 / 20</p>
                  </div>
                  <div className="rounded-field bg-base-200 p-3">
                    <p className="text-xs text-base-content/70">Document prêt</p>
                    <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-base-content">
                      <FileText className="size-4 text-primary" aria-hidden="true" />
                      PDF A4 portrait
                    </p>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-center text-xs text-base-content/70">
                Exemple d’aperçu — vos vraies données restent privées sur votre appareil.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16" aria-labelledby="features-title">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Tout ce qu’il faut</p>
            <h2 id="features-title" className="mt-2 text-2xl font-bold text-base-content sm:text-3xl">
              Un outil simple, fiable, fait pour la réalité du terrain
            </h2>
            <p className="mt-3 text-base text-base-content/80">
              Du premier élève inscrit à la fiche finale, le carnet suit votre travail sans vous compliquer la vie.
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm">
                <span className="flex size-11 items-center justify-center rounded-field bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-bold text-base-content">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-base-content/75">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-base-300 bg-base-100" aria-labelledby="steps-title">
          <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">Comment ça marche</p>
              <h2 id="steps-title" className="mt-2 text-2xl font-bold text-base-content sm:text-3xl">
                Prêt en trois étapes
              </h2>
            </div>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {STEPS.map((step) => (
                <li key={step.number} className="rounded-box border border-base-300 bg-base-200/40 p-5">
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-content">
                    {step.number}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-base-content">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-base-content/75">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="rounded-box border border-primary/20 bg-primary/5 p-6 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold text-base-content sm:text-3xl">Commencez votre carnet maintenant</h2>
              <p className="mt-3 text-base text-base-content/80">
                Ouvrez le carnet, créez votre première classe et saisissez vos notes. Tout reste sur votre appareil, même sans connexion.
              </p>
            </div>
            <div className="mt-6 shrink-0 lg:mt-0">
              <Link to="/tableau-de-bord" className="btn btn-outline min-h-11 rounded-field border-primary px-6 text-primary hover:bg-primary/10">
                Ouvrir mon carnet de notes
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <CookieConsentBanner />
    </div>
  );
}
