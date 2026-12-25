# Pré-contrôle M7 — jeu de 60 élèves (bout en bout)

Objectif : vérifier à l’échelle d’une classe réelle, **avant la séance terrain**, que le calcul, les exports, l’interface et la synchronisation tiennent la charge. Ce contrôle utilise un **jeu synthétique déterministe** (`frontend/src/exports/__tests__/fixture-60.js`) : aucune donnée réelle ni aucun profil d’enseignant n’est modifié.

Il **ne remplace pas M7** (`docs/M7-ESSAI.md`) : la séance avec un enseignant sur sa classe reste nécessaire pour valider la compréhension des statuts, le temps réel de saisie et le jugement visuel des documents.

## Jeu de données
- 60 élèves (noms togolais avec accents, ordre volontairement non alphabétique, 30 F / 30 M).
- 1 année, 3 périodes, 1 classe (`6e A`), 1 cours (coefficient 4), 4 évaluations par période (2 interrogations, 1 devoir, 1 composition), soit **720 notes** sur l’année.
- Cas limites sur la période 1 : ex æquo (`14 ; 14 ; 14 ; 14`), note hors barème (`22`), case vide, absence justifiée, absence non justifiée, dispense, virgule décimale (`13,75`), composition seule sans I/D.

## Résultats mesurés

| Étape | Résultat | Mesure |
|---|---|---|
| Moteur de calcul (période 1) | 60 fiches, tri français, rangs « 1, 2, 2, 4 », 2 non classés en fin de liste, `Total = Moyenne × 4`, statistiques cohérentes (effectif 60 = 58 évalués + 2 non classés) | 15 ms |
| Classeur Excel | Feuilles `Notes` (60 lignes d’élèves) + `Statistiques` (effectif 60) | 225 ms |
| Fiche PDF A4 portrait | **2 pages**, 424 Ko, en-tête institutionnel et tableau répétés sur les 2 pages, 11 colonnes dans la largeur utile (≤ 186 mm), aucun débordement horizontal (x ≤ 548,5 pt sur 595 pt), `Page 1 / 2` et `Page 2 / 2`, statistiques et signatures | 278 ms |
| Récapitulatif annuel / relevé individuel / rapport statistique | 3 PDF A4 portrait valides, 60 lignes annuelles | 628 ms (ensemble) |
| Grille de saisie (desktop) | 60 lignes, 240 cellules (235 champs + 5 pastilles d’absence/dispense), virgule et hors-barème affichés | 479 ms (jsdom) |
| Vue mobile (liste par évaluation) | 60 cartes, `Élève 1 / 60`, champ + navigation « Élève suivant » | OK |
| Clôture de période | Snapshot figé strictement identique au calcul live, `source: 'snapshot'` | 26 ms |
| Synchronisation (API locale) | 309 opérations en lots de 50, re-push idempotent sans doublon ni conflit, pull paginé en 4 pages, isolation entre deux enseignants | 570 ms |

Fichier réel à ouvrir pour le **contrôle visuel** : `precheck-60-fiche.pdf` à la racine du dépôt (ignoré par Git).

## Points observés / à confirmer avec l’enseignant
1. **Statistiques sur les évalués** : les tranches, `count_ge_10` et `by_sex` portent sur les 58 élèves évalués et non sur l’effectif total de 60 (comportement conforme à `docs/DECISIONS.md`). À confirmer : le libellé « Effectif 60 » vs « Évalués 58 » est-il assez clair sur la fiche ?
2. **Note hors barème** : avec `22`, la note reste incluse dans le calcul (décision provisoire). Une moyenne supérieure à 20 sortirait des tranches `[0;20]` ; la règle définitive reste à trancher (`docs/DECISIONS.md`, question 3).
3. **Rendu visuel** : les contrôles automatiques garantissent le format A4 portrait, la répétition de l’en-tête, la pagination et l’absence de débordement, mais pas l’esthétique : ouvrir `precheck-60-fiche.pdf` avant la séance.

## Tests ajoutés
- `frontend/src/exports/__tests__/precheck-60.test.js` (5 tests)
- `frontend/src/features/grades/__tests__/GradeGrid.test.jsx` (cas 60 élèves)
- `backend/tests/scale-60.test.js` (1 test)

## Conclusion
Aucune régression bloquante à l’échelle de 60 élèves. Le système est prêt pour l’essai terrain M7, sous réserve du contrôle visuel du PDF et des décisions scolaires ouvertes.
