---
name: carnet-notes
description: Construire le carnet de notes hors connexion pour enseignants (classes, élèves, notes, moyennes, rangs avec ex æquo, statistiques, fiches PDF et Excel, synchronisation). À charger avant toute tâche sur ce projet - code React ou FastAPI, modèle de données, migration, règle de calcul, synchronisation, export, tests, déploiement - même pour une petite modification.
---

# Carnet de notes des enseignants (hors connexion d'abord)

## 1. Mission

Application web installable pour les enseignants du Togo. Chacun s'inscrit librement et gratuitement, gère ses classes et ses matières, saisit les notes et obtient moyennes, rangs, statistiques et fiches PDF/Excel.

Utilisateurs : enseignants sur téléphone Android modeste ou ordinateur, réseau faible ou absent. Interface en français.

Principes, par ordre d'importance :

1. **Aucune note perdue.** Toute saisie est écrite localement avant toute autre action.
2. **Calculs exacts et identiques partout.** Un seul moteur de calcul, testé.
3. **Tout fonctionne sans réseau**, sauf l'inscription, la première connexion, la réinitialisation du mot de passe et la synchronisation.
4. **Simple** : saisir les notes d'une classe de 60 élèves doit rester rapide.
5. **Ne pas inventer de règle scolaire.** En cas de doute, poser une question courte et noter la réponse dans `docs/DECISIONS.md`.

## 2. Méthode de travail

- En début de session : lire ce fichier, `docs/DECISIONS.md` et `git log -n 15`.
- Avancer un jalon à la fois (section 11). Ne pas passer au suivant si les tests échouent.
- Après chaque étape, répondre : **Fait**, **Comment tester**, **Décisions**, **Prochaine étape**.
- Commits petits (`feat:`, `fix:`, `test:`, `docs:`).
- Code, tables et routes en anglais ; interface et documentation en français.

## 3. Stack

- **Frontend** : JavaScript, React 18, Vite, React Router, TailwindCSS, DaisyUI, Dexie (IndexedDB), `vite-plugin-pwa`, ExcelJS, jsPDF + jspdf-autotable, Papa Parse, decimal.js-light.
- **Backend** : Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2 (synchrone), Alembic, PostgreSQL, `argon2-cffi`, PyJWT.
- **Tests** : Vitest (calculs, stockage), Pytest (API, synchronisation), Playwright (parcours hors connexion).
- **Déploiement** : Cloudflare Pages (frontend), Render (API), Neon (base), Brevo (e-mails par API).

```
carnet-notes/
├── frontend/src/
│   ├── domain/      # moteur de calcul : fonctions pures, sans React ni Dexie
│   ├── db/          # schéma Dexie et dépôts
│   ├── sync/        # file d'attente, push, pull, conflits
│   ├── exports/     # PDF et Excel
│   ├── features/    # écrans par fonctionnalité
│   └── components/  # composants réutilisables
├── backend/app/     # core, models, schemas, services, api/v1
└── docs/            # DECISIONS.md, API.md
```

L'interface lit et écrit uniquement dans Dexie. Seul `sync/` parle à l'API pour les données.

## 4. Fonctionnalités

- **Compte** : inscription, connexion, mot de passe oublié, profil, établissement, code PIN local (verrouillage d'écran, pas un chiffrement).
- **Organisation** : années scolaires, trimestres ou semestres, classes, matières, coefficient par couple classe + matière, reprise d'une année à l'autre.
- **Élèves** : saisie, import Excel/CSV avec aperçu et signalement des doublons, transfert, abandon, redoublement, archivage.
- **Notes** : interrogations, devoirs, compositions ; barème par évaluation ; saisie en grille (Entrée = élève suivant) ; annulation ; historique.
- **Résultats** : moyennes par période et annuelle, rangs, appréciations, statistiques.
- **Documents** : fiche de notes, récapitulatif annuel par classe et matière, relevé individuel, rapport statistique, en PDF et Excel.
- **Sécurité** : clôture et réouverture de période, sauvegarde et restauration par fichier.

Hors périmètre : portail parents, bulletins toutes matières, comptes école, partage de classes entre collègues.

## 5. Modèle de données

Champs communs : `id` (UUID créé sur l'appareil), `teacher_id`, `version` (attribuée par le serveur), `updated_at`, `deleted_at`.

| Table | Champs principaux |
|---|---|
| `school_year` | label, period_type |
| `period` | year_id, order, weight, status (open/closed), snapshot |
| `class_group` | year_id, name |
| `subject` | name |
| `course` | class_id, subject_id, coefficient, formula, template_id |
| `student` | class_id, last_name, first_names, sex, number, repeating, birth_date, status |
| `assessment` | course_id, period_id, type, label, date, max_score |
| `grade` | assessment_id, student_id, value, status |
| `template` | name, settings |

- Unicité de `grade` : `(assessment_id, student_id)`. Son `id` se déduit de ce couple (UUID v5), pour que deux appareils créent la même ligne.
- `grade.status` : `present`, `absent_justified`, `absent_unjustified`, `exempt`.
- Suppression logique uniquement.
- Une base Dexie par enseignant sur l'appareil.

## 6. Règles de calcul (formule par défaut, modifiable par `course`)

1. Ramener chaque note sur 20 : `value / max_score * 20`.
2. `MI` = moyenne des interrogations ; `MD` = moyenne des devoirs.
3. `MC` (moyenne de classe) = `(MI + MD) / 2`. Si une catégorie est vide, `MC` = l'autre.
4. `Moy` = `(MC + Compo) / 2`. S'il y a plusieurs compositions, faire d'abord leur moyenne.
5. Sans composition saisie pour la classe : `Moy = MC`, marquée « provisoire ».
6. `Total` = `Moy × coefficient`.
7. Annuelle = moyenne des `Moy` pondérée par le poids des périodes (poids égaux par défaut). Période manquante : calculer sur les autres et marquer « incomplète ».

Notes spéciales : absence justifiée et dispense sont exclues ; absence non justifiée vaut 0 ; case vide est exclue et la fiche est signalée « incomplète ». Élève sans note à la composition pour absence justifiée ou dispense : « non classé » (à confirmer avec les enseignants).

Arrondi : garder la précision pendant le calcul (decimal.js-light), arrondir au plus proche à 2 décimales (5 vers le haut) la moyenne finale. `Total`, rang, appréciation et moyenne annuelle partent de cette valeur arrondie.

Rangs : méthode « 1, 2, 2, 4 ». Ex æquo si les moyennes arrondies sont égales, avec la mention « ex ». Les non classés sont en fin de liste. Tri alphabétique avec `Intl.Collator('fr')`.

Appréciations (modifiables) : ≥16 Très bien ; ≥14 Bien ; ≥12 Assez bien ; ≥10 Passable ; ≥8 Insuffisant ; <8 Faible.

Statistiques : effectif, évalués, non classés, moyenne de classe, plus forte et plus faible, nombre et taux ≥10, tranches [0;5[, [5;10[, [10;12[, [12;14[, [14;16[, [16;20], détail par sexe, évolution par période.

Cas de test obligatoire : I = 14 et 16, D = 13, Compo = 15 donne MC 14,00 et Moy 14,50. Avec coefficient 4 : 58.

## 7. Hors connexion et synchronisation

**PWA** : précacher toute l'application. Proposer les mises à jour sans recharger de force. Versionner les migrations Dexie et les tester avec des données existantes.

**Écriture** : la donnée et l'opération en attente (`outbox`) sont écrites dans la même transaction Dexie.

**Push** `POST /api/v1/sync/push` : lot d'opérations `{op_id, entity, id, base_version, data}`, parents avant enfants. Le serveur mémorise `op_id` : un renvoi ne duplique rien. Réponse par opération : `applied`, `conflict` ou `rejected` (avec motif).

**Pull** `GET /api/v1/sync/pull?cursor=` : tout ce qui a changé depuis le curseur, suppressions comprises, par pages. Le curseur est un numéro de séquence serveur, jamais l'heure de l'appareil. Pendant un push, verrouiller la ligne de l'enseignant pour qu'aucun numéro ne soit sauté.

**Conflits** : si `base_version` diffère de la version serveur, ne rien écraser. Afficher les deux valeurs et laisser l'enseignant choisir. Une modification sur une période clôturée est rejetée et signalée.

**Déclenchement** : à l'ouverture, au retour du réseau, après une saisie (avec délai) et par bouton. Ne pas dépendre de Background Sync. Ne pas se fier à `navigator.onLine` seul.

**Protection** : demander `navigator.storage.persist()`, afficher le nombre de changements non synchronisés, rappeler de faire une sauvegarde fichier.

**Session** : les données locales restent accessibles sans jeton valide. Une session expirée ne vide jamais l'`outbox`. La déconnexion avec des changements en attente demande une confirmation explicite.

## 8. Modèles de documents et exports

Modèle par défaut, personnalisable par réglages (pas d'éditeur libre) : en-tête (école, logo, devise, mentions), colonnes affichées et renommées, statistiques, signatures. Export et import du modèle en fichier JSON validé.

- Une fiche = une classe + une matière + une période.
- PDF généré sur l'appareil, A4 paysage, en-tête du tableau répété, pages numérotées.
- Embarquer une police Unicode (Noto Sans) pour les noms avec ɖ, ɛ, ɔ, ŋ.
- Excel : feuille des notes et feuille des statistiques, notes en nombres et non en texte.
- Clôturer une période fige formule, modèle et résultats dans `snapshot`.

## 9. API et sécurité

- Routes : `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `/sync/push`, `/sync/pull`, sous `/api/v1`.
- Argon2, jeton d'accès court, jeton de rafraîchissement de 30 jours avec rotation dans un cookie HttpOnly et Secure.
- `teacher_id` vient toujours du jeton. Vérifier aussi que chaque parent référencé appartient à cet enseignant. Tester qu'un enseignant A ne peut ni lire ni modifier les données de B.
- Limiter les tentatives de connexion ; CORS limité au frontend ; aucun secret dans le dépôt ; aucun nom d'élève dans les logs.

## 10. Données personnelles

Les élèves sont souvent mineurs : sexe, matricule et date de naissance sont les seuls champs sensibles utiles, et la date de naissance reste facultative. Permettre la suppression définitive du compte et de ses données (exception à la suppression logique). Vérifier les obligations de la loi togolaise n° 2019-014 avant la mise en ligne.

## 11. Jalons et critères de réussite

| Jalon | Contenu | Terminé quand |
|---|---|---|
| M1 | Moteur de calcul | Tests : ex æquo, absences, cases vides, arrondis, annuelle |
| M2 | Application locale (Dexie, classes, élèves, notes, résultats) | Les données survivent à la fermeture |
| M3 | PWA, exports, modèles, sauvegarde fichier | Tout fonctionne en mode avion |
| M4 | Comptes et API | Isolation entre enseignants testée ; données locales rattachées au compte |
| M5 | Synchronisation et conflits | Deux appareils convergent ; push répété sans doublon |
| M6 | Statistiques avancées, historique, clôture | Une période clôturée ne change plus |
| M7 | Essai avec des enseignants | Une classe réelle traitée de la saisie à la fiche |

Avant M4, l'application fonctionne avec un profil local, sans compte.

## 12. Interface, UX et maintenance

À mettre en place au début de M2, avant les écrans.

### Thème : une seule source de couleurs

Thème DaisyUI (Tailwind 4, DaisyUI 5) défini dans `src/styles/theme.css` :

| Rôle | Jeton | Couleur |
|---|---|---|
| Fond de page (blanc cendré) | `base-200` | `#F3F4F6` |
| Cartes, sidebar, fenêtres | `base-100` | `#FFFFFF` |
| Bordures | `base-300` | `#E5E7EB` |
| Texte | `base-content` | `#111827` |
| Principale | `primary` | `#1D4ED8` |
| Réussite / alerte / erreur | `success` `warning` `error` | `#15803D` `#B45309` `#B91C1C` |

Aucune couleur écrite en dur dans les composants : utiliser uniquement les jetons. Les couleurs des PDF et Excel sont dans `src/exports/theme.js`.

### Fichiers réutilisables

```
src/
├── styles/theme.css
├── config/       # navigation.js, labels.js, defaults.js
├── layouts/      # AppLayout, Sidebar, Topbar
├── components/   # Button, Card, Input, Select, Modal, ConfirmDialog,
│                 # DataTable, PageHeader, StatCard, EmptyState, SyncBadge, Toast
├── hooks/        # useSidebar, useOnlineStatus, useAutoSave
└── features/     # classes, students, grades, results, exports, settings
```

Un motif répété deux fois devient un composant. Viser moins de 200 lignes par composant. Les liens du menu viennent de `config/navigation.js`.

### Sidebar

Icônes Lucide React (`ChevronLeft` `<`, `ChevronRight` `>`).

- **Desktop (≥ 1024 px)** : ouverte (icônes et libellés) avec bouton `<` ; fermée (icônes seules, avec infobulles) avec bouton `>`. Le choix est mémorisé.
- **Mobile** : fermée par défaut ; bouton `>` pour l'ouvrir par-dessus la page ; `<`, un appui à côté, Échap ou le choix d'un lien la referment.
- Boutons avec `aria-label` et `aria-expanded`.
- Menu : Tableau de bord, Classes, Saisie des notes, Résultats, Documents, Paramètres.

### UX

- Trois gestes au plus pour arriver à la saisie ; proposer « Reprendre la dernière saisie » sur le tableau de bord.
- Saisie : colonne des noms et en-têtes fixes, clavier numérique (`inputMode="decimal"`), virgule acceptée, note hors barème signalée immédiatement.
- Sur mobile : saisie d'une évaluation à la fois, en liste, avec bouton « élève suivant ».
- État toujours visible : « Enregistré sur l'appareil », « 3 changements à synchroniser », « Synchronisé ».
- Annulation après une action ; confirmation avant suppression ou clôture.
- Écrans vides avec une action claire (« Créer ma première classe »).
- Zones tactiles d'au moins 44 px, contraste AA, jamais la couleur seule pour indiquer un état.
- Vérifier à 360 px de large ; seuls les grands tableaux défilent horizontalement.

## 13. Interdits

- Écrire une couleur en dur dans un composant.

- Faire dépendre la saisie ou les calculs du réseau.
- Écraser un conflit sans prévenir.
- Effacer des données locales non synchronisées sans confirmation.
- Dupliquer le moteur de calcul dans les écrans ou les exports.
- Ajouter une fonctionnalité hors périmètre sans accord.
