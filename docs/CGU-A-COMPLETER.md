# CGU — version provisoire complétée, points à vérifier

Tous les marqueurs `[À compléter : …]` ont été remplacés dans `/conditions-generales` par une **version provisoire complète**, établie à partir des informations fournies par l’éditeur :

- **Éditeur** : M. AMOUZOU Kodjo, enseignant et FabManager, physicien de formation, agissant à titre personnel.
- **Contact** : `kodjoa502@gmail.com` (`frontend/src/config/legal.js`, qui réutilise `frontend/src/config/privacy.js`).
- **Site** : `https://mesnotes.pages.dev`, version 1.0 en vigueur depuis le 25 décembre 2026.
- **Identité visible** : le nom de l’éditeur apparaît aussi dans le pied de page de toutes les pages.

## Ce que vous pouvez ajuster vous-même (facultatif, sans bloquer la publication)

| Point | Valeur provisoire retenue | À vérifier selon votre situation |
|---|---|---|
| Adresse postale / téléphone / immatriculation | Non publiés ; les notifications s’adressent à l’e-mail de contact | À ajouter en section 1 et 12 seulement si vous souhaitez les rendre publics (personne physique : pas d’immatriculation obligatoire hors activité commerciale déclarée) |
| Adresse définitive du site | `https://mesnotes.pages.dev` | À remplacer si vous utilisez un domaine personnalisé (`SITE_PUBLIC_URL` dans `legal.js`) |
| Date d’entrée en vigueur | 25 décembre 2026 | À modifier si vous publiez plus tard (`TERMS_EFFECTIVE_DATE`) |
| Délais (réponse 15 j, suppression 30 j, préavis d’arrêt 30 j, annonce de changement 15 j) | Délais indicatifs raisonnables | À confirmer selon votre capacité de traitement manuel des demandes |
| Responsabilité / droit applicable / juridiction | Dommages directs prouvés, droit togolais, tribunaux de Lomé après tentative amiable | **À faire relire par un professionnel du droit au Togo** (notamment au regard de la loi n° 2019-014) avant une diffusion large ; ne constitue pas un avis juridique |

Les constantes sont centralisées dans `frontend/src/config/legal.js` : une seule modification y répercute les changements sur la page CGU et le pied de page.
