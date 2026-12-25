# Décisions

Ce fichier consigne les règles retenues et les questions ouvertes du projet.
Principe : ne pas inventer de règle scolaire. Toute règle par défaut issue de `SKILL.md` et non encore confirmée est appliquée provisoirement et signalée ci-dessous.

## Règles et choix

| Date | Sujet | Décision | Statut |
|---|---|---|---|
| 2026-12-24 | Périmètre M1 | Moteur de calcul pur dans `frontend/src/domain/` (fonctions sans React ni Dexie), testé avec Vitest. Aucune interface, base locale, API ou export dans ce jalon. | Retenu |
| 2026-12-24 | Arrondi | Précision conservée pendant tout le calcul (`decimal.js-light`) ; la moyenne finale est arrondie au plus proche à 2 décimales (5 vers le haut). `Total`, rang, appréciation et moyenne annuelle partent de cette valeur arrondie. | Issu de `SKILL.md` §6 |
| 2026-12-24 | Poids des périodes | `weight = 1` par défaut lorsqu'une période n'indique pas de poids ; moyenne annuelle pondérée sur les seules périodes disponibles pour l'élève, avec mention `incomplete`. | Issu de `SKILL.md` §6 |
| 2026-12-24 | Classement | Méthode « 1, 2, 2, 4 » sur les moyennes arrondies, mention `ex` en cas d'égalité, non classés en fin de liste sans rang ; tri alphabétique `Intl.Collator('fr')` sur nom puis prénoms. | Issu de `SKILL.md` §6 |
| 2026-12-24 | Appréciations | ≥16 Très bien ; ≥14 Bien ; ≥12 Assez bien ; ≥10 Passable ; ≥8 Insuffisant ; <8 Faible, calculées sur la moyenne arrondie. | Issu de `SKILL.md` §6 |
| 2026-12-24 | Statistiques | `évalués` = élèves ayant une moyenne ; `non_classés` = les autres ; `effectif = évalués + non_classés`. `taux_ge_10` est un pourcentage (0–100) arrondi à 2 décimales. | Précision d'implémentation |
| 2026-12-24 | « Non classé » et « incomplet » | Les deux mentions sont indépendantes : une absence justifiée ou une dispense à la composition rend l'élève « non classé » sans rendre sa fiche « incomplète » si les autres cases sont renseignées. | Précision d'implémentation |
| 2026-12-24 | Saisie numérique | Le moteur accepte nombres et chaînes numériques avec virgule ou point décimal ; une cellule vide est exclue et signale la fiche `incomplete` ; une valeur non numérique est exclue et signalée dans les diagnostics. Une évaluation sans aucune note saisie pour la classe n'est pas traitée comme une case vide (fiche `provisoire` si c'est la composition). | Issu de `SKILL.md` §6 + §12 |
| 2026-12-24 | Notes hors barème | Une note < 0 ou > `max_score` est signalée dans les diagnostics (`out_of_range`) mais reste incluse dans le calcul, sans règle d'exclusion inventée. | À confirmer |
| 2026-12-24 | Moyenne de classe sans MI ni MD | Si un élève n'a aucune note d'interrogation ni de devoir mais une composition, `Moy = Compo` (symétrique à la règle « si une catégorie est vide, l'autre ») et la fiche est signalée `incomplete`. | À confirmer |
| 2026-12-24 | `course.formula` | Le jalon M1 n'implémente que la formule par défaut ; toute autre valeur lève une erreur explicite plutôt que de calculer silencieusement une règle non définie. Le format des formules personnalisées reste à spécifier. | À confirmer |
| 2026-12-24 | Secrets | Aucun fichier `.env` contenant des secrets n'est lu ni créé ; les motifs `.env` et `.env.*` sont ignorés par Git. | Retenu |
| 2026-12-24 | Profil local M2 | Avant M4, un profil local sans compte est créé dans `localStorage` (`carnet-notes:local-profile`) et identifie une base Dexie `carnet-notes-<teacher_id>` par enseignant sur l'appareil. | Issu de `SKILL.md` §5 et §11 |
| 2026-12-24 | Écriture atomique | Chaque création, modification ou suppression logique écrit l'entité et son opération `outbox` (`status: pending`) dans une seule transaction Dexie. `version` reste `null` localement jusqu'à l'attribution par le serveur en M4/M5. | Issu de `SKILL.md` §5 et §7 |
| 2026-12-24 | Clé d'une note | `grade.id` est un UUID v5 déterministe du couple `(assessment_id, student_id)` : deux appareils produisent la même clé pour la même note. | Issu de `SKILL.md` §5 |
| 2026-12-24 | Annulation locale | L'annulation après une action réenregistre l'état précédent avec une nouvelle opération `outbox` ; l'historique n'est jamais effacé. La suppression définitive de la base locale demande une confirmation explicite dans Paramètres. | Retenu |
| 2026-12-24 | Police de l'interface | `Quicksand` (demande « Quickland » corrigée après confirmation) embarquée localement via `@fontsource/quicksand` (400/500/600/700), définie comme `--font-sans` / `--default-font-family` dans `src/styles/theme.css`. Aucun appel à Google Fonts : l'affichage reste hors ligne ; repli sur `Noto Sans` / police système pour les caractères absents de Quicksand. | Retenu |
| 2026-12-24 | Alignement et responsive | Mise en page alignée à gauche sur toutes les tailles : barre supérieure (menu et titre à gauche, badges à droite), titres de pages et de cartes, statistiques, formulaires, listes et tableaux. Le centrage est réservé aux états vides isolés, aux messages de table vide et aux icônes de la sidebar réduite. Sur mobile, les contrôles passent en pleine largeur et les lignes d'entités s'empilent sans centrage. | Retenu |

## Questions ouvertes à confirmer avec les enseignants

1. **Composition absente justifiée ou dispense** : `SKILL.md` §6 propose « non classé » pour un élève sans note à la composition pour absence justifiée ou dispense. Comportement implémenté par défaut en M1 ; confirmation à recueillir.
2. **Formule personnalisable** (`course.formula`) : quel format et quelles règles les enseignants doivent-ils pouvoir exprimer ?
3. **Note hors barème** : exclure, bloquer la saisie ou ramener au barème ?
4. **Absence d'interrogation et de devoir** pour un élève : confirmer `Moy = Compo` avec signalement `incomplete`.

| 2026-12-25 | Backend M4 sans dépendance npm | API Node.js ESM (`node:http` + `node:sqlite` + `node:crypto`) sans paquet npm, pour fonctionner dans l’environnement contraint. Les routes `/api/v1/auth/*` et `/api/v1/sync/*` sont posées ; le push/pull est idempotent et isolé par `teacher_id`. | Retenu (technique) |
| 2026-12-25 | Authentification M4 | Mots de passe hachés Argon2id (`node:crypto`), jeton d’accès court signé (HS256), jeton de rafraîchissement 30 jours en cookie `HttpOnly`/`SameSite=Lax` (rotation à chaque refresh, révocation au logout/reset). Réponse générique sur mot de passe oublié. | Issu de `SKILL.md` §9 |
| 2026-12-25 | Rattachement des données locales au compte | À la connexion/inscription, le profil local est lié au compte. Si la base Dexie locale n’était pas liée à un compte, elle est renommée vers `carnet-notes-<teacher_id>` ; si une base du compte existe déjà sur l’appareil, elle est conservée (pas d’écrasement silencieux). Les données locales restent accessibles hors ligne. | Issu de `SKILL.md` §7/§11 |
| 2026-12-25 | Déconnexion avec outbox en attente | La déconnexion demande une confirmation explicite quand des changements locaux ne sont pas synchronisés ; la session locale est effacée mais la base locale n’est pas vidée. | Issu de `SKILL.md` §7 |

| 2026-12-25 | Synchronisation M5 | Déclencheurs : ouverture, retour en ligne, retour de focus, délai après saisie (4 s) et bouton manuel. `push` en lots (50 ops) puis `pull` paginé par curseur serveur (`server_seq`), avec relecture de la session via refresh token. Pas de Background Sync ; `navigator.onLine` n’est qu’un indicateur. | Issu de `SKILL.md` §7 |
| 2026-12-25 | Conflits M5 | Si `base_version` diffère (ou modification locale pendant qu’une version serveur arrive), l’opération locale passe en `conflict` et rien n’est écrasé. L’UI propose « Garder la mienne / Garder la version serveur / Décider plus tard ». « Garder la mienne » réenfile une opération avec le `base_version` serveur courant. | Issu de `SKILL.md` §7 |

| 2026-12-25 | Clôture de période M6 | La clôture fige un `snapshot` (version 1) sur la période : résultats calculés par cours (fiche domaine), évaluations concernées et modèle courant. Les pages Résultats/Documents lisent le snapshot quand la période est clôturée ; une période clôturée sans snapshot (ancienne donnée) retombe sur le calcul live mais reste signalée comme clôturée. | Issu de `SKILL.md` §6-§8 |
| 2026-12-25 | Modifications sur période clôturée M6 | Les écritures locales sur notes/évaluations d’une période clôturée sont bloquées (erreur explicite côté UI) ; la réouverture est possible et supprime le verrou/snapshot (la prochaine clôture refait un snapshot). Le serveur rejette aussi les push de note/évaluation/période clôturée (`period_closed`), sauf la réouverture (`status: open`). | Issu de `SKILL.md` §7-§8 |
| 2026-12-25 | Historique M6 | Historique implémenté comme évolution par période (moyenne classe, taux ≥10, min/max, évalués, statut ouvert/clôturé) sur la page Résultats, calculée depuis les snapshots des périodes clôturées et le calcul live des périodes ouvertes. Pas de journal d’audit détaillé par note. | Retenu (MVP) |
| 2026-12-25 | Orientation PDF | Demande explicite de l’enseignant : tous les PDF passent en **A4 portrait** (au lieu du paysage indiqué dans `SKILL.md` §8), avec en-tête institutionnel (emblème ou logo, nom d’établissement, bandeau de titre, encart année/période/coefficient), tableau à largeurs adaptatives, cartes de statistiques, signatures et numérotation de pages. Le moteur de calcul et les colonnes sont inchangés. | Retenu (retour terrain M7) |
