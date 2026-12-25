import { describe, expect, it } from 'vitest';
import { httpsRedirectUrl, isLocalOrPrivateHost } from '../https.js';

describe('redirection HTTP -> HTTPS', () => {
  it('construit une redirection HTTPS sur un domaine public en conservant chemin, requête et fragment', () => {
    expect(httpsRedirectUrl({
      protocol: 'http:',
      hostname: 'mesnotes.pages.dev',
      host: 'mesnotes.pages.dev',
      pathname: '/politique-de-confidentialite',
      search: '?a=1',
      hash: '#duree',
    })).toBe('https://mesnotes.pages.dev/politique-de-confidentialite?a=1#duree');
  });

  it('ne redirige ni les pages déjà en HTTPS, ni le développement local ou le LAN', () => {
    for (const hostname of ['localhost', '127.0.0.1', '[::1]', '192.168.1.20', '10.0.0.5', '172.16.2.3', '172.31.255.1', 'ordinateur.local']) {
      expect(isLocalOrPrivateHost(hostname)).toBe(true);
      expect(httpsRedirectUrl({ protocol: 'http:', hostname, host: hostname, pathname: '/' })).toBeNull();
    }
    expect(httpsRedirectUrl({ protocol: 'https:', hostname: 'mesnotes.pages.dev', host: 'mesnotes.pages.dev' })).toBeNull();
    expect(httpsRedirectUrl({ protocol: 'http:', hostname: '172.32.0.1', host: '172.32.0.1' }))
      .toBe('https://172.32.0.1/');
  });
});
