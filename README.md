# Carnet de notes des enseignants (hors connexion d'abord)

Application web installable pour les enseignants du Togo : classes, élèves, notes, moyennes, rangs, statistiques et fiches PDF/Excel. Voir `SKILL.md` pour le cahier des charges complet et `docs/DECISIONS.md` pour les règles retenues et les questions ouvertes.

## État : jalons M1–M6 livrés

Le moteur de calcul reste dans `frontend/src/domain/` : fonctions pures, sans React, Dexie ni réseau. Point d'entrée public : `frontend/src/domain/index.js`. Aucun écran ni dépôt ne duplique les règles de calcul.

L'application fonctionne hors ligne avec un profil local (sans compte obligatoire) : années scolaires, périodes, classes, matières, cours, élèves, évaluations et notes sont enregistrés dans une base Dexie sur l'appareil, avec une opération `outbox` écrite dans la même transaction. Les données survivent à la fermeture du navigateur et à la réouverture, y compris hors ligne.

Fonctionnalités livrées :
- **M1–M2** : moteur de calcul testé + application locale Dexie (classes, élèves, saisie, résultats).
- **M3** : PWA installable/précachée, exports PDF/Excel sur l’appareil, modèle personnalisable, sauvegarde/restauration JSON.
- **M4** : comptes enseignant (API locale Node), rattachement des données locales au compte, isolation par enseignant.
- **M5** : synchronisation push/pull par curseur serveur, idempotence `op_id`, résolution de conflits (garder la mienne / serveur / plus tard).
- **M6** : statistiques avancées (tranches, par sexe, évolution par période), historique par période, clôture/réouverture de période avec snapshot figé (formule/modèle/résultats) ; une période clôturée bloque les modifications de notes/évaluations.

## Lancer l'application

```bash
cd frontend
npm install
npm run dev
```

Backend API (optionnel en local, requis pour compte/sync) :

```bash
cd backend
cp .env.example .env   # renseigner APP_SECRET ; DATABASE_URL pour Postgres/Neon
npm install
npm run dev
```

- Sans `DATABASE_URL`, le backend utilise un SQLite local (`backend/data/app.db`) — pratique en dev.
- Avec `DATABASE_URL`, le backend utilise PostgreSQL (ex. Neon) — recommandé en déploiement.
- Frontend : définir `VITE_API_URL` vers l'URL de l'API (ex. `http://127.0.0.1:3001`).
- Déploiement cross-site (frontend Cloudflare Pages + backend Render) : `COOKIE_SECURE=true`, `COOKIE_SAMESITE=None`, et `CORS_ORIGIN` doit contenir exactement l'origine Cloudflare Pages (ex. `https://mon-app.pages.dev`).

## Tester et compiler

```bash
cd frontend
npm test
npm run build

cd ../backend
npm test
```

Les tests couvrent :

- le moteur de calcul (cas obligatoire I = 14 et 16, D = 13, Compo = 15 → MC 14,00, Moy 14,50, Total 58 avec coefficient 4 ; ex æquo, absences, cases vides, arrondis, statistiques, moyenne annuelle, snapshot de clôture) ;
- la persistance Dexie (atomicité avec l'`outbox`, suppression logique, clé UUID v5 d'une note, conservation des données après fermeture/réouverture, calcul rechargé, clôture/réouverture de période et blocage des modifications) ;
- l'interface (affichage du tableau de bord sans compte, saisie avec virgule et signalement immédiat d'une note hors barème).
- le backend (auth, isolation entre enseignants, sync idempotente, rejet des modifications sur période clôturée).

## M7 — essai avec des enseignants

Le jalon M7 ne peut pas être validé automatiquement : il faut une classe réelle traitée de la saisie à la fiche. La checklist d’essai est dans `docs/M7-ESSAI.md`.
