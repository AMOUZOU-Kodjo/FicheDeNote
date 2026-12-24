import { BRACKETS } from './constants.js';
import { Decimal, decimalAverage, round2 } from './decimal.js';

function summarizeGroup(rows) {
  const averages = rows.filter((row) => row.moyenne !== null).map((row) => row.moyenne);
  return {
    effectif: rows.length,
    evalues: averages.length,
    non_classes: rows.length - averages.length,
    average: round2(decimalAverage(averages)),
  };
}

/** Statistiques d'une fiche de notes (ou d'une moyenne annuelle), à partir des moyennes arrondies. */
export function computeStatistics(rows) {
  const evaluated = rows.filter((row) => row.moyenne !== null);
  const countGe10 = evaluated.filter((row) => row.moyenne >= 10).length;

  const bySex = {};
  for (const row of rows) {
    const key = row.sex ?? 'unknown';
    if (!bySex[key]) bySex[key] = [];
    bySex[key].push(row);
  }
  const bySexSummary = Object.fromEntries(
    Object.entries(bySex).map(([key, group]) => [key, summarizeGroup(group)]),
  );

  return {
    effectif: rows.length,
    evalues: evaluated.length,
    non_classes: rows.length - evaluated.length,
    class_average: round2(decimalAverage(evaluated.map((row) => row.moyenne))),
    highest: evaluated.length ? Math.max(...evaluated.map((row) => row.moyenne)) : null,
    lowest: evaluated.length ? Math.min(...evaluated.map((row) => row.moyenne)) : null,
    count_ge_10: countGe10,
    rate_ge_10: evaluated.length
      ? round2(new Decimal(countGe10).div(evaluated.length).mul(100))
      : null,
    brackets: BRACKETS.map((bracket) => ({
      label: bracket.label,
      min: bracket.min,
      max: bracket.max,
      count: evaluated.filter(
        (row) =>
          row.moyenne >= bracket.min &&
          (bracket.maxInclusive ? row.moyenne <= bracket.max : row.moyenne < bracket.max),
      ).length,
    })),
    by_sex: bySexSummary,
  };
}
