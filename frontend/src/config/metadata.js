import { SITE_PUBLIC_URL } from './legal.js';

/** Titre unique (< 60 caractères) et description meta (< 155 caractères) par page. */
export const SOCIAL_IMAGE_URL = `${SITE_PUBLIC_URL}/og-image.png`;

export const PAGE_METADATA = Object.freeze({
  '/': {
    title: 'Carnet de notes hors ligne pour enseignants',
    description: 'Classes, élèves, notes, moyennes et fiches PDF/Excel A4 portrait, entièrement hors ligne. Vos données restent sur votre appareil.',
  },
  '/tableau-de-bord': {
    title: 'Tableau de bord | Carnet de notes',
    description: 'Retrouvez vos classes, élèves, évaluations et l’état de synchronisation de votre carnet de notes hors ligne.',
  },
  '/classes': {
    title: 'Classes et matières | Carnet de notes',
    description: 'Organisez années scolaires, périodes, classes, cours et coefficients, puis clôturez vos périodes.',
  },
  '/eleves': {
    title: 'Élèves | Carnet de notes',
    description: 'Ajoutez et gérez vos élèves par classe : nom, prénoms, sexe, matricule et date de naissance facultatifs.',
  },
  '/grades': {
    title: 'Saisie des notes | Carnet de notes',
    description: 'Saisissez vos notes par évaluation, gérez absences et dispenses, et retirez une évaluation sans perte.',
  },
  '/results': {
    title: 'Résultats et statistiques | Carnet de notes',
    description: 'Consultez moyennes, rangs, appréciations, statistiques et évolution par période de vos classes.',
  },
  '/documents': {
    title: 'Documents PDF et Excel | Carnet de notes',
    description: 'Générez fiches de notes, récapitulatifs annuels, relevés et statistiques en PDF A4 portrait ou Excel.',
  },
  '/settings': {
    title: 'Paramètres et sauvegarde | Carnet de notes',
    description: 'Gérez profil local, compte, conflits de synchronisation, réinitialisation et sauvegarde fichier.',
  },
  '/politique-de-confidentialite': {
    title: 'Politique de confidentialité | Carnet de notes',
    description: 'Données collectées, cookies, durées de conservation et contact pour supprimer vos données.',
  },
  '/conditions-generales': {
    title: 'Conditions générales | Carnet de notes',
    description: 'Règles d’utilisation : accès, usage hors ligne, responsabilités, propriété intellectuelle et contact.',
  },
});

export const DEFAULT_METADATA = PAGE_METADATA['/tableau-de-bord'];

export function getPageMetadata(pathname) {
  return PAGE_METADATA[pathname] ?? DEFAULT_METADATA;
}
