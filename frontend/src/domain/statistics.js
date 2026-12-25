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
function roundRate(count, total) {
  return total ? round2(new Decimal(count).div(total).mul(100)) : null;
}

export function computeStatistics(rows) {
  const evaluated = rows.filter((row) => row.moyenne !== null);
  const countGe10 = evaluated.filter((row) => row.moyenne >= 10).length;
  const countLt10 = evaluated.filter((row) => row.moyenne < 10).length;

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
    count_lt_10: countLt10,
    rate_ge_10: roundRate(countGe10, evaluated.length),
    rate_lt_10: roundRate(countLt10, evaluated.length),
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

/** Évolution des indicateurs par période (pour résultats annuels/historique). */
export function computePeriodEvolution(periods = [], sheets = []) {
  const byPeriod = new Map(sheets.map((sheet) => [sheet.period_id, sheet]));
  return periods.map((period) => {
    const sheet = byPeriod.get(period.id);
    const stats = sheet?.statistics;
    return {
      period_id: period.id,
      order: period.order,
      status: period.status ?? 'open',
      closed_at: period.closed_at ?? null,
      effectif: stats?.effectif ?? 0,
      evalues: stats?.evalues ?? 0,
      class_average: stats?.class_average ?? null,
      rate_ge_10: stats?.rate_ge_10 ?? null,
      highest: stats?.highest ?? null,
      lowest: stats?.lowest ?? null,
    };
  });
}
