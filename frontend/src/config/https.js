/**
 * Redirection HTTP -> HTTPS en défense en profondeur (le levier principal reste la
 * configuration « Always Use HTTPS » de l'hébergeur, voir docs/HTTPS-ET-COOKIES.md).
 * Les réseaux locaux / privés sont exclus pour ne pas casser les tests sur le LAN.
 */
export function isLocalOrPrivateHost(hostname = '') {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  );
}

export function httpsRedirectUrl({ protocol, hostname, host, pathname = '/', search = '', hash = '' }) {
  if (protocol !== 'http:' || isLocalOrPrivateHost(hostname)) return null;
  return `https://${host}${pathname}${search}${hash}`;
}

export function enforceHttps() {
  if (typeof window === 'undefined' || import.meta.env.DEV) return false;
  const target = httpsRedirectUrl(window.location);
  if (!target) return false;
  window.location.replace(target);
  return true;
}
