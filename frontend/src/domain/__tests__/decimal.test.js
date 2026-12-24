import { describe, expect, it } from 'vitest';
import { decimalAverage, parseGradeValue, round2, toDecimal } from '../decimal.js';

describe('decimal helpers', () => {
  it('accepte nombres, points et virgules décimales', () => {
    expect(toDecimal(14.5).toString()).toBe('14.5');
    expect(toDecimal('14.5').toString()).toBe('14.5');
    expect(toDecimal(' 14,5 ').toString()).toBe('14.5');
    expect(toDecimal('0').toString()).toBe('0');
  });

  it('rejette les valeurs non numériques', () => {
    expect(toDecimal(null)).toBeNull();
    expect(toDecimal(undefined)).toBeNull();
    expect(toDecimal('')).toBeNull();
    expect(toDecimal('abc')).toBeNull();
    expect(toDecimal('14,5,6')).toBeNull();
    expect(toDecimal(Number.NaN)).toBeNull();
  });

  it('distingue case vide et valeur invalide', () => {
    expect(parseGradeValue(null)).toEqual({ value: null, empty: true, invalid: false });
    expect(parseGradeValue('  ')).toEqual({ value: null, empty: true, invalid: false });
    expect(parseGradeValue('abs')).toEqual({ value: null, empty: false, invalid: true });
    expect(parseGradeValue('12,25').value.toString()).toBe('12.25');
  });

  it('arrondit au plus proche à 2 décimales, 5 vers le haut', () => {
    expect(round2('14.505')).toBe(14.51);
    expect(round2('14.5')).toBe(14.5);
    expect(round2('9.994')).toBe(9.99);
    expect(round2('0.005')).toBe(0.01);
    expect(round2(null)).toBeNull();
  });

  it('conserve la précision lors des moyennes intermédiaires', () => {
    expect(decimalAverage(['14', '16']).toString()).toBe('15');
    expect(decimalAverage([])).toBeNull();
    expect(decimalAverage([null, '1', '1', '1']).toString()).toBe('1');
  });
});
