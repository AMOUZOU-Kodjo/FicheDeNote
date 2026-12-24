import Decimal from 'decimal.js-light';
import { DECIMAL_PLACES } from './constants.js';

const NUMERIC_PATTERN = /^[+-]?\d+(\.\d+)?$/;

/** Convertit un nombre ou une chaîne (virgule ou point) en Decimal, ou null si ce n'est pas numérique. */
export function toDecimal(value) {
  if (value === null || value === undefined || value instanceof Decimal) {
    return value instanceof Decimal ? value : null;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? new Decimal(value) : null;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().replace(',', '.');
    if (normalized === '' || !NUMERIC_PATTERN.test(normalized)) return null;
    return new Decimal(normalized);
  }
  return null;
}

/** Distingue une case vide d'une valeur non numérique, sans lever d'erreur sur la saisie. */
export function parseGradeValue(raw) {
  if (raw === null || raw === undefined) {
    return { value: null, empty: true, invalid: false };
  }
  if (typeof raw === 'string' && raw.trim() === '') {
    return { value: null, empty: true, invalid: false };
  }
  const value = toDecimal(raw);
  if (value === null) {
    return { value: null, empty: false, invalid: true };
  }
  return { value, empty: false, invalid: false };
}

/** Arrondi au plus proche à 2 décimales, 5 vers le haut (half up), sans état global. */
export function round2(value) {
  const decimal = toDecimal(value);
  if (decimal === null) return null;
  return Number(decimal.toDecimalPlaces(DECIMAL_PLACES, Decimal.ROUND_HALF_UP).toString());
}

/** Moyenne arithmétique en précision décimale ; null si aucune valeur. */
export function decimalAverage(values) {
  const decimals = values.filter((value) => value !== null && value !== undefined);
  if (decimals.length === 0) return null;
  const sum = decimals.reduce((total, value) => total.plus(value), new Decimal(0));
  return sum.div(decimals.length);
}

export { Decimal };
