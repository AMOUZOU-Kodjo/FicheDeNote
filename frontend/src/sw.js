import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { NetworkFirst } from 'workbox-strategies';

// Précache complet pour le fonctionnement hors ligne (PWA installable).
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// Le bouton « Appliquer » de la bannière envoie SKIP_WAITING au SW en attente.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Navigation (ex. rafraîchissement sur /settings) : réseau d'abord, puis cache
// de navigation, puis coquille précachée. Évite un ERR_FAILED si le précache
// est absent ou périmé (le handler par défaut de Workbox est cache-only).
const navigationHandler = new NetworkFirst({
  cacheName: 'carnet-notes-navigation',
  networkTimeoutSeconds: 3,
  plugins: [
    {
      async handlerDidError() {
        return (await matchPrecache('/index.html')) || Response.error();
      },
    },
  ],
});

registerRoute(new NavigationRoute(navigationHandler));
