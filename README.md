# Carnet de notes des enseignants (hors connexion d'abord)

Application web installable pour les enseignants du Togo : classes, élèves, notes, moyennes, rangs, statistiques et fiches PDF/Excel. Voir `SKILL.md` pour le cahier des charges complet et `docs/DECISIONS.md` pour les règles retenues et les questions ouvertes.

## État : jalon M1 — moteur de calcul

Le moteur se trouve dans `frontend/src/domain/` : fonctions pures, sans React, Dexie ni réseau. Il applique la formule par défaut (ramenage sur 20, MI, MD, MC, composition, `Total = moyenne arrondie × coefficient`), le classement « 1, 2, 2, 4 » avec ex æquo, les appréciations, les statistiques et la moyenne annuelle pondérée.

Point d'entrée public : `frontend/src/domain/index.js`.

```js
import { computePeriodSheet } from './frontend/src/domain/index.js';

const sheet = computePeriodSheet({ course, period, students, assessments, grades });
```

## Tester

```bash
cd frontend
npm install
npm test
```

Les tests Vitest couvrent le cas obligatoire (I = 14 et 16, D = 13, Compo = 15 → MC 14,00, Moy 14,50, Total 58 avec coefficient 4), les ex æquo, les absences, les cases vides, les arrondis, les statistiques et la moyenne annuelle.
