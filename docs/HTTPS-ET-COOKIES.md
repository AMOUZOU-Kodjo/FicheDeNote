# HTTPS, cookies (CNIL) et métadonnées

## 1. HTTPS : ce que l’application fait déjà
- `frontend/public/_headers` (lu par Cloudflare Pages) : `Strict-Transport-Security: max-age=31536000`, `Content-Security-Policy: upgrade-insecure-requests`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
- `frontend/src/config/https.js` appelé avant le montage dans `main.jsx` : redirige `http://` → `https://` si un domaine public est chargé en HTTP (désactivé en développement et sur `localhost` / adresses privées du LAN).
- `frontend/src/api/client.js` : en production, une `VITE_API_URL` HTTP sur un domaine public est élevée en HTTPS.
- Aucun lien, script, police ou ressource externe en HTTP : tout est embarqué ou en HTTPS.

## 2. Ce que vous devez régler chez votre hébergeur

### Cloudflare (site `mesnotes.pages.dev` ou domaine personnalisé)
1. **SSL/TLS → Edge Certificates** : activer **« Always Use HTTPS »**. C’est ce réglage qui renvoie `301` de `http://…` vers `https://…` **avant** que la requête n’atteigne Pages. `_redirects` ne gère pas le passage HTTP → HTTPS.
2. **SSL/TLS → Edge Certificates** : activer **HSTS** (`max-age=31536000`). N’ajouter `includeSubDomains` et `preload` que si tous les sous-domaines sont définitivement en HTTPS.
3. **SSL/TLS → Overview** : mode **Full (strict)** si un certificat valide protège l’origine ; laisser « Flexible » uniquement si l’origine n’a pas de TLS (moins sûr).
4. **Workers & Pages → votre projet → Custom domains** : vérifier que le domaine est actif avec un certificat valide (géré par Cloudflare).
5. *(Optionnel)* Si « Always Use HTTPS » n’est pas disponible sur le domaine nu `pages.dev`, ajouter une **Redirect Rule** : lorsque `http.host` correspond au domaine → redirection `https://${http.host}${http.request.uri.path}` avec code **301**.
6. **Variables de build** du projet Pages : `VITE_API_URL=https://carnet-notes-mfut.onrender.com` (jamais en `http://`).

### Render (API `carnet-notes-mfut.onrender.com`)
1. HTTPS est activé et le certificat est renouvelé automatiquement pour les domaines `onrender.com` ; vérifier dans **Settings → Custom Domain / TLS** qu’aucun avertissement de certificat n’est présent.
2. Variables d’environnement :
   - `CORS_ORIGIN=https://mesnotes.pages.dev` (origine exacte, en HTTPS)
   - `COOKIE_SECURE=true`
   - `COOKIE_SAMESITE=None` (obligatoire pour le cookie cross-site Pages ↔ Render ; `Secure` est ajouté automatiquement)
3. Activer HSTS si l’option est proposée pour le domaine.

### Neon (base PostgreSQL)
- `DATABASE_URL` doit utiliser le mode SSL/TLS requis par Neon (`sslmode=require`, fourni par défaut dans la chaîne de connexion Neon). Ne jamais laisser de connexion `sslmode=disable`.

### Vérification après déploiement
```bash
curl -I http://mesnotes.pages.dev/            # doit répondre 301 / Location: https://…
curl -I https://mesnotes.pages.dev/           # doit contenir Strict-Transport-Security
curl -I https://carnet-notes-mfut.onrender.com/api/health   # 200
```
Depuis le navigateur : le cadenas doit être présent sur toutes les pages et aucun contenu mixte ne doit apparaître dans la console.

**Vérifications en ligne effectuées le 2026-12-25 (déploiement `1006446`) :**
- `http://mesnotes.pages.dev/` → `301 Location: https://mesnotes.pages.dev/` (« Always Use HTTPS » actif au bord Cloudflare).
- `https://mesnotes.pages.dev/` → `200` avec `Strict-Transport-Security: max-age=31536000`, `Content-Security-Policy: upgrade-insecure-requests`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` et `Permissions-Policy`.
- `/robots.txt`, `/sitemap.xml`, `/og-image.png`, `/favicon.ico`, `/apple-touch-icon.png` et les icônes PWA → `200` (non interceptés par `/* /index.html 200`).
- `https://carnet-notes-mfut.onrender.com/api/health` → `200 {"ok":true}` ; préflight `OPTIONS /api/auth/login` avec `Origin: https://mesnotes.pages.dev` → `204` avec `Access-Control-Allow-Origin: https://mesnotes.pages.dev` et `Access-Control-Allow-Credentials: true`.

## 3. Bandeau de consentement (CNIL)
- Implémenté dans `frontend/src/components/CookieConsentBanner.jsx` et `frontend/src/privacy/consent.js`.
- **Aucun traceur non essentiel n’est chargé** : l’application n’utilise aucun outil de mesure ni cookie publicitaire. Seuls le cookie `refresh_token` (HttpOnly), `localStorage` (profil, session, préférence de menu, choix de consentement), IndexedDB et le cache PWA sont nécessaires au fonctionnement et exemptés de consentement.
- Tout futur traceur optionnel doit passer par `runIfConsented()`, qui vérifie l’accord explicite avant chargement.
- Boutons **« Accepter »** et **« Refuser »** de même taille, même couleur et même contraste ; pas de case pré-cochée, pas de « continuer » équivalent à un accord, refus sans blocage de l’application.
- Lien **« Gérer les cookies »** dans le pied de page pour changer d’avis (retirer ou donner son accord) à tout moment, aussi facilement que lors du premier choix.
- Choix mémorisé dans `carnet-notes:cookie-consent` pour **6 mois**, puis renouvellement de la demande (durée recommandée par la CNIL).
- **Aucun réglage à faire dans votre hébergeur pour les cookies** tant qu’aucun outil de mesure n’est installé : n’ajoutez pas de Google Tag Manager ni de script analytics avant d’avoir complété la politique de confidentialité et le bandeau.

## 4. Titres et descriptions meta
- Table unique par route dans `frontend/src/config/metadata.js`, appliquée à chaque navigation par `frontend/src/hooks/usePageMeta.js`.
- 9 titres uniques, tous < 60 caractères ; 9 descriptions toutes < 155 caractères, décrivant précisément chaque page.
- `frontend/index.html` porte les valeurs par défaut pour le premier affichage avant l’hydratation React.
- Un test vérifie l’unicité et les limites de longueur de toutes les entrées.

## 5. Aperçu social, favicons, sitemap et accessibilité
- **Open Graph et Twitter Card** : balises statiques dans `frontend/index.html` et mises à jour à chaque route par `usePageMeta.js` (titre, description, `og:url`, image 1200 × 630, `twitter:card=summary_large_image`). Image d’aperçu : `frontend/public/og-image.png`, dérivée du logo `frontend/public/icons/icon.svg`.
- **Favicons** générés depuis le même logo : `favicon.ico` (16/32/48), `favicon-16x16.png`, `favicon-32x32.png`, `favicon-48x48.png`, `apple-touch-icon.png` (180 × 180, iPhone/iPad) et `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png` (Android/PWA). Déclarés dans `index.html` et le manifeste ; précachés par le service worker.
- **Sitemap et robots** : `frontend/public/sitemap.xml` liste les 9 routes publiques en `https://mesnotes.pages.dev` ; `frontend/public/robots.txt` contient `Allow: /` et `Sitemap: https://mesnotes.pages.dev/sitemap.xml`. Aucun `Disallow` ni `X-Robots-Tag` : aucune page importante n’est bloquée. `_redirects` (`/* /index.html 200`) ne s’applique qu’aux chemins sans fichier statique, donc `robots.txt`, `sitemap.xml` et les icônes sont servis directement.
- **Textes alternatifs** : les icônes décoratives `lucide` sont `aria-hidden="true"` ; le logo porte `alt="Logo du Carnet de notes"` dans la barre supérieure et `alt=""` dans la barre latérale où le texte « Carnet de notes » l’accompagne.
- **Contraste WCAG AA** : jetons `success #166534`, `warning #9A3412`, `error #991B1B`, textes secondaires à au moins 70 % d’opacité, boutons désactivés lisibles ; vérifié par `src/__tests__/contrast.test.js` et par mesure navigateur sur les 9 pages.
- **375 px** : aucun défilement horizontal, textes ≥ 12 px, cibles tactiles ≥ 44 × 44 px, menu mobile et tableaux légales en cartes empilées ; vérifié par mesure navigateur sur les 9 pages.
