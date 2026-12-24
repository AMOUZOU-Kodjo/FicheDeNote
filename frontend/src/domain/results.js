import {
  APPRECIATION_THRESHOLDS,
  ASSESSMENT_TYPES,
  DEFAULT_COEFFICIENT,
  DEFAULT_FORMULA,
  DEFAULT_PERIOD_WEIGHT,
  EXCLUDED_STATUSES,
} from './constants.js';
import { Decimal, decimalAverage, round2, toDecimal } from './decimal.js';
import { resolveGrade } from './grades.js';
import { computeStatistics } from './statistics.js';

const collator = new Intl.Collator('fr');

export function sortStudents(students) {
  return [...students].sort(
    (a, b) =>
      collator.compare(a.last_name ?? '', b.last_name ?? '') ||
      collator.compare(a.first_names ?? '', b.first_names ?? '') ||
      collator.compare(String(a.number ?? ''), String(b.number ?? '')) ||
      collator.compare(String(a.id ?? ''), String(b.id ?? '')),
  );
}

export function appreciate(moyenne) {
  if (moyenne === null || moyenne === undefined) return null;
  return APPRECIATION_THRESHOLDS.find((threshold) => moyenne >= threshold.min).label;
}

/** Classement « 1, 2, 2, 4 » sur la moyenne arrondie ; les non classés restent en fin de liste. */
export function rankRows(rows, key = 'moyenne') {
  const classified = rows
    .filter((row) => row[key] !== null && row[key] !== undefined)
    .sort((a, b) => b[key] - a[key]);
  const unranked = rows.filter((row) => row[key] === null || row[key] === undefined);

  const ranked = [];
  for (let start = 0; start < classified.length; ) {
    const value = classified[start][key];
    let end = start;
    while (end < classified.length && classified[end][key] === value) end += 1;
    const rank = start + 1;
    const exAequo = end - start > 1;
    for (let index = start; index < end; index += 1) {
      ranked.push({
        ...classified[index],
        rank,
        ex_aequo: exAequo,
        mention: exAequo ? 'ex' : '',
      });
    }
    start = end;
  }

  return [
    ...ranked,
    ...unranked.map((row) => ({ ...row, rank: null, ex_aequo: false, mention: '' })),
  ];
}

function toDecimalOrThrow(value, label) {
  const decimal = toDecimal(value);
  if (decimal === null) throw new Error(`Invalid ${label}: ${value}`);
  return decimal;
}

function assertDefaultFormula(formula) {
  if (formula !== null && formula !== undefined && formula !== DEFAULT_FORMULA) {
    throw new Error(`Unsupported formula: ${formula}`);
  }
}

/**
 * Calcule la fiche d'une classe + matière + période.
 * Toutes les entrées sont des objets simples : aucune dépendance à React, Dexie ou au réseau.
 */
export function computePeriodSheet({ course, period, students = [], assessments = [], grades = [] }) {
  assertDefaultFormula(course?.formula);
  const coefficient = toDecimalOrThrow(course?.coefficient ?? DEFAULT_COEFFICIENT, 'coefficient');
  if (coefficient.lt(0)) throw new Error(`Invalid coefficient: ${course.coefficient}`);

  const diagnostics = [];
  const knownAssessments = [];
  for (const assessment of assessments) {
    if (assessment.course_id != null && course?.id != null && assessment.course_id !== course.id) {
      continue;
    }
    if (assessment.period_id != null && period?.id != null && assessment.period_id !== period.id) {
      continue;
    }
    const type = typeof assessment.type === 'string' ? assessment.type.trim().toLowerCase() : '';
    if (!Object.values(ASSESSMENT_TYPES).includes(type)) {
      diagnostics.push({
        code: 'unknown_assessment_type',
        assessment_id: assessment.id,
        type: assessment.type ?? null,
      });
      continue;
    }
    const maxScore = toDecimalOrThrow(assessment.max_score, `max_score for assessment ${assessment.id}`);
    if (maxScore.lte(0)) {
      throw new Error(`Invalid max_score for assessment ${assessment.id}: ${assessment.max_score}`);
    }
    knownAssessments.push({ ...assessment, type });
  }

  const scopedStudents = sortStudents(
    students.filter(
      (student) =>
        student.class_id == null || course?.class_id == null || student.class_id === course.class_id,
    ),
  );
  const studentIds = new Set(scopedStudents.map((student) => student.id));
  const assessmentIds = new Set(knownAssessments.map((assessment) => assessment.id));

  const gradeByKey = new Map();
  const enteredAssessments = new Set();
  for (const grade of grades) {
    if (!assessmentIds.has(grade.assessment_id) || !studentIds.has(grade.student_id)) continue;
    enteredAssessments.add(grade.assessment_id);
    const key = `${grade.assessment_id}\u0000${grade.student_id}`;
    if (gradeByKey.has(key)) {
      diagnostics.push({
        code: 'duplicate_grade',
        assessment_id: grade.assessment_id,
        student_id: grade.student_id,
      });
    }
    gradeByKey.set(key, grade);
  }

  const resolvedByStudent = new Map(scopedStudents.map((student) => [student.id, []]));
  for (const assessment of knownAssessments) {
    for (const student of scopedStudents) {
      const grade = gradeByKey.get(`${assessment.id}\u0000${student.id}`) ?? {
        student_id: student.id,
        value: null,
      };
      const resolved = resolveGrade(grade, assessment);
      if (resolved.invalid_value) {
        diagnostics.push({
          code: 'invalid_value',
          assessment_id: assessment.id,
          student_id: student.id,
        });
      }
      if (resolved.out_of_range) {
        diagnostics.push({
          code: 'out_of_range',
          assessment_id: assessment.id,
          student_id: student.id,
        });
      }
      resolvedByStudent.get(student.id).push(resolved);
    }
  }

  const typeById = new Map(knownAssessments.map((assessment) => [assessment.id, assessment.type]));
  const averageForType = (resolved, type) =>
    decimalAverage(
      resolved
        .filter((entry) => !entry.excluded && typeById.get(entry.assessment_id) === type)
        .map((entry) => entry.scaled),
    );

  const classCompositionEntered = knownAssessments
    .filter((assessment) => assessment.type === ASSESSMENT_TYPES.COMPOSITION)
    .some((assessment) =>
      scopedStudents.some((student) => {
        const entry = resolvedByStudent
          .get(student.id)
          .find((item) => item.assessment_id === assessment.id);
        return entry !== undefined && !entry.excluded;
      }),
    );

  const rawRows = scopedStudents.map((student) => {
    const resolved = resolvedByStudent.get(student.id);
    const grades = Object.fromEntries(
      resolved.map((entry) => [
        entry.assessment_id,
        {
          raw: entry.raw === null ? null : Number(entry.raw.toString()),
          scaled: entry.scaled === null ? null : Number(entry.scaled.toString()),
          status: entry.status,
          excluded: entry.excluded,
          reason: entry.reason,
          empty_cell: entry.empty_cell,
          invalid_value: entry.invalid_value,
          out_of_range: entry.out_of_range,
        },
      ]),
    );

    const mi = averageForType(resolved, ASSESSMENT_TYPES.INTERROGATION);
    const md = averageForType(resolved, ASSESSMENT_TYPES.DEVOIR);
    const compo = averageForType(resolved, ASSESSMENT_TYPES.COMPOSITION);
    const mc = mi !== null && md !== null ? mi.plus(md).div(2) : (mi ?? md);

    const compositionExclusions = resolved.filter(
      (entry) =>
        typeById.get(entry.assessment_id) === ASSESSMENT_TYPES.COMPOSITION &&
        EXCLUDED_STATUSES.includes(entry.status),
    );
    const nonClasseReason =
      compo === null && compositionExclusions.length > 0 ? compositionExclusions[0].status : null;

    let moyenneDecimal = null;
    const flags = [];
    if (nonClasseReason) {
      flags.push('non_classe');
    } else if (mc !== null && compo !== null) {
      moyenneDecimal = mc.plus(compo).div(2);
    } else if (mc !== null) {
      moyenneDecimal = mc;
      flags.push(classCompositionEntered ? 'incomplete' : 'provisoire');
    } else if (compo !== null) {
      moyenneDecimal = compo;
      flags.push('incomplete');
    } else {
      flags.push('incomplete');
    }

    const emptyCells = resolved
      .filter(
        (entry) =>
          (entry.empty_cell || entry.invalid_value) &&
          enteredAssessments.has(entry.assessment_id),
      )
      .map((entry) => entry.assessment_id);
    if (emptyCells.length > 0 && !flags.includes('incomplete')) flags.push('incomplete');

    const moyenne = round2(moyenneDecimal);
    const total = moyenne === null ? null : round2(new Decimal(moyenne).mul(coefficient));

    return {
      student_id: student.id,
      last_name: student.last_name ?? '',
      first_names: student.first_names ?? '',
      number: student.number ?? null,
      sex: student.sex ?? null,
      grades,
      categories: {
        interrogation: mi === null ? null : Number(mi.toString()),
        devoir: md === null ? null : Number(md.toString()),
        composition: compo === null ? null : Number(compo.toString()),
      },
      mc: mc === null ? null : Number(mc.toString()),
      moyenne_exacte: moyenneDecimal === null ? null : Number(moyenneDecimal.toString()),
      moyenne,
      total,
      appreciation: appreciate(moyenne),
      rank: null,
      ex_aequo: false,
      mention: '',
      classified: moyenne !== null,
      non_classe: moyenne === null,
      non_classe_reason: nonClasseReason,
      provisoire: flags.includes('provisoire'),
      incomplete: flags.includes('incomplete'),
      empty_cells: emptyCells,
      flags,
    };
  });

  const rows = rankRows(rawRows);
  return {
    course_id: course?.id ?? null,
    period_id: period?.id ?? null,
    coefficient: Number(coefficient.toString()),
    formula: course?.formula ?? DEFAULT_FORMULA,
    rows,
    statistics: computeStatistics(rows),
    diagnostics,
  };
}

/** Moyenne annuelle pondérée par les poids des périodes, calculée sur les périodes disponibles. */
export function computeAnnualAverage({ periodAverages = {}, periods = [] }) {
  let weightedSum = new Decimal(0);
  let totalWeight = new Decimal(0);
  const periodsUsed = [];
  const periodsMissing = [];

  for (const period of periods) {
    const weight = toDecimalOrThrow(period.weight ?? DEFAULT_PERIOD_WEIGHT, `weight for period ${period.id}`);
    if (weight.lte(0)) throw new Error(`Invalid weight for period ${period.id}: ${period.weight}`);
    const average = toDecimal(periodAverages[period.id]);
    if (average === null) {
      periodsMissing.push(period.id);
      continue;
    }
    weightedSum = weightedSum.plus(average.mul(weight));
    totalWeight = totalWeight.plus(weight);
    periodsUsed.push(period.id);
  }

  if (periodsUsed.length === 0) {
    return {
      value: null,
      incomplete: true,
      periods_used: [],
      periods_missing: periods.map((period) => period.id),
    };
  }

  return {
    value: round2(weightedSum.div(totalWeight)),
    incomplete: periodsMissing.length > 0,
    periods_used: periodsUsed,
    periods_missing: periodsMissing,
  };
}

/** Moyennes annuelles de toutes les périodes d'un cours, avec classement et statistiques. */
export function computeAnnualResults({ course, periods = [], sheets = [] }) {
  assertDefaultFormula(course?.formula);
  const periodIds = new Set(periods.map((period) => period.id));
  const studentsById = new Map();

  for (const sheet of sheets) {
    if (!periodIds.has(sheet.period_id)) {
      throw new Error(`Sheet for unknown period: ${sheet.period_id}`);
    }
    for (const row of sheet.rows ?? []) {
      let entry = studentsById.get(row.student_id);
      if (!entry) {
        entry = {
          student_id: row.student_id,
          last_name: row.last_name ?? '',
          first_names: row.first_names ?? '',
          sex: row.sex ?? null,
          averages: {},
        };
        studentsById.set(row.student_id, entry);
      }
      entry.averages[sheet.period_id] = row.moyenne;
    }
  }

  const students = sortStudents([...studentsById.values()]);
  const rawRows = students.map((student) => {
    const periodAverages = Object.fromEntries(
      periods.map((period) => [period.id, student.averages[period.id] ?? null]),
    );
    const annual = computeAnnualAverage({ periodAverages, periods });
    return {
      student_id: student.student_id,
      last_name: student.last_name,
      first_names: student.first_names,
      sex: student.sex,
      moyenne: annual.value,
      appreciation: appreciate(annual.value),
      incomplete: annual.incomplete,
      periods_used: annual.periods_used,
      periods_missing: annual.periods_missing,
      rank: null,
      ex_aequo: false,
      mention: '',
    };
  });

  const rows = rankRows(rawRows);
  return {
    course_id: course?.id ?? null,
    rows,
    statistics: computeStatistics(rows),
  };
}
