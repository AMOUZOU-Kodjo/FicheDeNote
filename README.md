# Carnet de notes des enseignants (hors connexion d'abord)

Application web installable pour les enseignants du Togo : classes, élèves, notes, moyennes, rangs, statistiques et fiches PDF/Excel. Voir `SKILL.md` pour le cahier des charges complet et `docs/DECISIONS.md` pour les règles retenues et les questions ouvertes.

## État : jalon M2 — application locale

Le moteur de calcul reste dans `frontend/src/domain/` : fonctions pures, sans React, Dexie ni réseau. Point d'entrée public : `frontend/src/domain/index.js`. Aucun écran ni dépôt ne duplique les règles de calcul.

L'application fonctionne avec un profil local, sans compte : les années scolaires, périodes, classes, matières, cours, élèves, évaluations et notes sont enregistrés dans une base Dexie sur l'appareil, avec une opération `outbox` écrite dans la même transaction. Les données survivent à la fermeture du navigateur et à la réouverture, y compris hors ligne.

Parcours : **Classes et matières** (année, période, classe, matière, coefficient) → **Élèves** → **Saisie des notes** → **Résultats**. Le tableau de bord propose « Reprendre la dernière saisie ».

## Lancer l'application

```bash
cd frontend
npm install
npm run dev
```

## Tester et compiler

```bash
cd frontend
npm test
npm run build
```

Les tests Vitest couvrent :

- le moteur de calcul (cas obligatoire I = 14 et 16, D = 13, Compo = 15 → MC 14,00, Moy 14,50, Total 58 avec coefficient 4 ; ex æquo, absences, cases vides, arrondis, statistiques, moyenne annuelle) ;
- la persistance Dexie (atomicité avec l'`outbox`, suppression logique, clé UUID v5 d'une note, conservation des données après fermeture et réouverture de la base, puis calcul de la fiche à partir des données rechargées) ;
- l'interface (affichage du tableau de bord sans compte, saisie avec virgule et signalement immédiat d'une note hors barème).
