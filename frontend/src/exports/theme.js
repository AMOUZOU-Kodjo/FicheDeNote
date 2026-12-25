/**
 * Couleurs des documents et du manifeste PWA : miroir JS des jetons du §12
 * définis dans `src/styles/theme.css`. Aucun composant n'importe ce fichier :
 * les composants utilisent exclusivement les jetons DaisyUI.
 */
export const EXPORT_THEME = Object.freeze({
  primary: '#1D4ED8',
  base200: '#F3F4F6',
  base100: '#FFFFFF',
  base300: '#E5E7EB',
  baseContent: '#111827',
  success: '#166534',
  warning: '#9A3412',
  error: '#991B1B',
});

/** Convertit un code `#RRGGBB` en ARGBC opaque pour ExcelJS. */
export function argb(hex) {
  return `FF${hex.replace('#', '').toUpperCase()}`;
}

/** Convertit un code `#RRGGBB` en triplet RGB pour jsPDF. */
export function rgb(hex) {
  const value = hex.replace('#', '');
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}
