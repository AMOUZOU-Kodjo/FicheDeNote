# M7 — Essai avec des enseignants

Objectif du jalon (SKILL.md §11) : **une classe réelle traitée de la saisie à la fiche**.

Cet essai doit être fait avec un enseignant, sur son appareil (Android modeste ou ordinateur), de préférence avec un cas réel. L’agent ne peut pas valider ce jalon seul : il faut un retour terrain.

## Préparation (avant la séance)

- Vérifier que l’app fonctionne en local : `cd frontend && npm install && npm run build` puis `npm run preview` (ou `npm run dev`).
- Ouvrir l’app une première fois avec réseau pour installer/précacher la PWA, puis tester en **mode avion**.
- Préparer une sauvegarde vide ou un profil propre (Paramètres → Réinitialiser les données locales, après confirmation).
- Avoir une classe réelle : nom de classe, liste d’élèves, matières/cours, coefficients, barèmes, périodes.

## Scénario d’essai (à réaliser de bout en bout)

1. **Créer l’organisation**
   - Créer l’année scolaire et les périodes.
   - Créer la classe, la matière, le cours (coefficient).
   - Ajouter les élèves (vérifier l’ordre alphabétique).
2. **Saisir les notes**
   - Créer les évaluations (interrogation/devoir/composition, barème).
   - Saisir une classe réelle (viser 60 élèves si possible).
   - Tester : virgule décimale, case vide, absence justifiée/non justifiée, dispense, note hors barème.
   - Quitter puis rouvrir l’app (mode avion) : vérifier que les notes sont toujours là.
3. **Contrôler les résultats**
   - Vérifier moyenne/rang/appréciation sur quelques élèves connus.
   - Vérifier le cas obligatoire si utile : I 14,16 ; D 13 ; Compo 15 → MC 14,00 ; Moy 14,50 ; Total 58 (coef 4).
   - Vérifier les statistiques (effectif, ≥10, tranches, par sexe, évolution).
4. **Exporter les documents**
   - Générer la fiche de notes PDF et Excel.
   - Vérifier lisibilité A4 portrait, noms, colonnes, statistiques, total/rang.
   - Générer récap annuel / relevé individuel / rapport statistique si pertinent.
5. **Clôturer la période**
   - Clôturer la période ; confirmer que les notes ne se modifient plus.
   - Réouvrir seulement si nécessaire, puis reclôturer (nouveau snapshot).
6. **Sauvegarde / compte (optionnel selon contexte)**
   - Exporter une sauvegarde JSON.
   - Si serveur disponible : créer un compte / se connecter, synchroniser, vérifier l’absence de conflit.

## Critère de réussite M7

- [ ] Une classe réelle a été créée.
- [ ] Les notes ont été saisies pour la période.
- [ ] Les moyennes/rangs/statistiques ont été vérifiés par l’enseignant.
- [ ] La fiche PDF/Excel a été générée et jugée utilisable.
- [ ] La période a été clôturée sans perte ni modification inattendue.
- [ ] Les blocages/irritants UX ont été notés.

## Points à observer (retours terrain)

- Temps de saisie pour ~60 élèves.
- Compréhension des statuts (présent, absent justifié, absent non justifié, dispense).
- Compréhension de « non classé », « incomplet », « provisoire ».
- Lisibilité mobile à 360 px et ergonomie du clavier numérique.
- Besoin réel de formule personnalisée, barème hors 20, appréciations personnalisées.
- Confiance dans les exports (colonnes, mentions, signature, en-tête établissement).

## Questions ouvertes à trancher avec les enseignants

Reprendre `docs/DECISIONS.md` :
1. Composition absente justifiée ou dispense → « non classé » ?
2. Formule personnalisable : format/règles attendues ?
3. Note hors barème : bloquer, exclure ou ramener au barème ?
4. Absence d’interrogation et de devoir avec composition : confirmer `Moy = Compo` + fiche incomplète.

Toute décision confirmée doit être consignée dans `docs/DECISIONS.md` avant changement de calcul.

## En cas de problème pendant l’essai

- Ne pas réinitialiser les données avant d’exporter une sauvegarde JSON.
- Noter : appareil, navigateur, mode avion/en ligne, classe/période concernée, action faite, message affiché.
- Si conflit de synchronisation : ne pas écraser aveuglément ; utiliser l’écran Conflits.
- Vérifier l’état « Enregistré sur l’appareil » / changements en attente.
