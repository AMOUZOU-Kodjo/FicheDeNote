import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import {
  GRADE_STATUSES,
  buildPeriodSnapshot,
  computeAnnualResults,
  computePeriodEvolution,
  computePeriodSheet,
  isPeriodClosed,
  resolvePeriodSheet,
  sortStudents,
} from '../../domain/index.js';
import { buildPeriodWorkbook } from '../excel.js';
import { buildAnnualPdf, buildPeriodPdf, buildStatisticsPdf, buildStudentPdf } from '../pdf.js';
import { DEFAULT_TEMPLATE } from '../template.js';
import { buildDataset60 } from './fixture-60.js';

const fetchLocalFont = async (url) => {
  const file = url.includes('700Bold')
    ? 'node_modules/@expo-google-fonts/noto-sans/700Bold/NotoSans_700Bold.ttf'
    : 'node_modules/@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf';
  return (await readFile(file)).toString('base64');
};

const dataset = buildDataset60();
const { course, students, assessments, grades, periods, meta } = dataset;
const period = periods[0];
const periodAssessments = assessments.filter((a) => a.period_id === period.id);
const sheet = computePeriodSheet({
  course,
  period,
  students,
  assessments: periodAssessments,
  grades,
});

describe('pré-contrôle M7 : 60 élèves de bout en bout', () => {
  it('calcule les 60 fiches avec tri, ex æquo, non classés et statistiques cohérentes', () => {
    expect(students).toHaveLength(60);
    expect(sheet.rows).toHaveLength(60);
    expect(sheet.coefficient).toBe(4);
    expect(sheet.formula).toBe('default');

    // Classés par moyenne décroissante, puis non classés en ordre alphabétique français.
    const sorted = sortStudents(students);
    for (let index = 1; index < sheet.rows.length; index += 1) {
      const previous = sheet.rows[index - 1].moyenne;
      const current = sheet.rows[index].moyenne;
      if (previous !== null && current !== null) expect(current).toBeLessThanOrEqual(previous);
    }
    expect(sheet.rows[0].rank).toBe(1);

    // Cas limites du jeu de données.
    expect(sheet.diagnostics.some((d) => d.code === 'out_of_range')).toBe(true);
    const twinA = sheet.rows.find((row) => row.student_id === 's01');
    const twinB = sheet.rows.find((row) => row.student_id === 's02');
    expect(twinA.moyenne).toBe(14);
    expect(twinB.moyenne).toBe(14);
    expect(twinA.rank).toBe(twinB.rank);
    expect(twinA.ex_aequo && twinB.ex_aequo).toBe(true);
    expect(twinA.mention).toBe('ex');
    expect(sheet.rows.some((row) => row.non_classe && row.non_classe_reason === GRADE_STATUSES.ABSENT_JUSTIFIED)).toBe(true);
    expect(sheet.rows.some((row) => row.non_classe && row.non_classe_reason === GRADE_STATUSES.EXEMPT)).toBe(true);
    expect(sheet.rows.some((row) => row.incomplete && row.categories.composition !== null && (row.categories.interrogation === null || row.categories.devoir === null))).toBe(true);

    // Les non classés sont tous en fin de liste, sans rang.
    const firstUnranked = sheet.rows.findIndex((row) => row.rank === null);
    expect(firstUnranked).toBeGreaterThan(0);
    const unranked = sheet.rows.slice(firstUnranked);
    expect(unranked.every((row) => row.rank === null && row.moyenne === null)).toBe(true);
    expect(unranked.map((row) => `${row.last_name} ${row.first_names}`))
      .toEqual(sorted
        .filter((student) => unranked.some((row) => row.student_id === student.id))
        .map((student) => `${student.last_name} ${student.first_names}`));

    // Rangs « 1, 2, 2, 4 » : deux ex æquo en tête → le suivant est 3e.
    expect(sheet.rows[2].rank).toBe(3);

    // Aucun résultat NaN ; Total = Moyenne × coefficient ; appréciation cohérente.
    for (const row of sheet.rows) {
      if (row.moyenne !== null) {
        expect(Number.isFinite(row.moyenne)).toBe(true);
        expect(row.total).toBeCloseTo(row.moyenne * 4, 2);
        expect(row.appreciation).toBeTruthy();
      } else {
        expect(row.total).toBeNull();
        expect(row.appreciation).toBeNull();
      }
    }

    const stats = sheet.statistics;
    expect(stats.effectif).toBe(60);
    expect(stats.evalues + stats.non_classes).toBe(60);
    expect(stats.brackets.reduce((sum, bracket) => sum + bracket.count, 0)).toBe(stats.evalues);
    expect(stats.count_ge_10 + stats.count_lt_10).toBe(stats.evalues);
    expect(stats.by_sex.F.effectif + stats.by_sex.M.effectif).toBe(60);
  });

  it('produit un classeur Excel complet (60 élèves + statistiques)', async () => {
    const workbook = buildPeriodWorkbook({ sheet, meta, template: DEFAULT_TEMPLATE });
    const reloaded = new ExcelJS.Workbook();
    await reloaded.xlsx.load(await workbook.xlsx.writeBuffer());
    expect(reloaded.worksheets.map((ws) => ws.name)).toEqual(['Notes', 'Statistiques']);
    const notes = reloaded.getWorksheet('Notes');
    expect(notes.getRow(6).getCell(2).value).toBe(`${sheet.rows[0].last_name} ${sheet.rows[0].first_names}`);
    expect(notes.getRow(65).getCell(2).value).toBe(`${sheet.rows[59].last_name} ${sheet.rows[59].first_names}`);
    expect(notes.getRow(66).getCell(2).value).toBeNull();
    expect(reloaded.getWorksheet('Statistiques').getCell('B2').value).toBe(60);
  });

  it('génère une fiche PDF A4 portrait multipage avec en-tête répété et sans débordement', async () => {
    const start = Date.now();
    const doc = await buildPeriodPdf({ sheet, meta, template: DEFAULT_TEMPLATE, fetchFont: fetchLocalFont });
    const elapsed = Date.now() - start;
    const pages = doc.getNumberOfPages();
    const bytes = doc.output('arraybuffer').byteLength;

    expect(doc.internal.pageSize.getWidth()).toBeCloseTo(210, 0);
    expect(doc.internal.pageSize.getHeight()).toBeCloseTo(297, 0);
    expect(pages).toBeGreaterThanOrEqual(2);
    expect(doc.lastAutoTable.finalY).toBeLessThan(297);
    const columns = doc.lastAutoTable.columns;
    expect(columns.length).toBeGreaterThan(10);
    const tableRight = columns.reduce((sum, column) => sum + column.width, 0);
    expect(tableRight).toBeLessThanOrEqual(186.5); // CONTENT_WIDTH = 210 - 2 * 12
    for (let page = 1; page <= pages; page += 1) {
      doc.setPage(page);
      expect(doc.internal.pages[page].length).toBeGreaterThan(1);
    }

    // Fichier réel à ouvrir pour le contrôle visuel de l'enseignant.
    await writeFile(resolve(process.cwd(), '..', 'precheck-60-fiche.pdf'), Buffer.from(doc.output('arraybuffer')));
    console.log(`[pré-contrôle 60] fiche PDF : ${pages} pages, ${Math.round(bytes / 1024)} Ko, ${elapsed} ms`);
  }, 60000);

  it('génère les trois autres documents à l’échelle de 60 élèves', async () => {
    const sheets = periods.map((p) => ({
      ...computePeriodSheet({
        course,
        period: p,
        students,
        assessments: assessments.filter((a) => a.period_id === p.id),
        grades,
      }),
      period_id: p.id,
    }));
    const annual = {
      periods,
      sheets,
      result: computeAnnualResults({ course, periods, sheets }),
      evolution: computePeriodEvolution(periods, sheets),
    };

    const [annualPdf, studentPdf, statsPdf] = await Promise.all([
      buildAnnualPdf({ annual, meta, template: DEFAULT_TEMPLATE, fetchFont: fetchLocalFont }),
      buildStudentPdf({ annual, sheet, student: sheet.rows[0], meta, template: DEFAULT_TEMPLATE, fetchFont: fetchLocalFont }),
      buildStatisticsPdf({ sheet, annual, meta, template: DEFAULT_TEMPLATE, fetchFont: fetchLocalFont }),
    ]);
    for (const doc of [annualPdf, studentPdf, statsPdf]) {
      expect(doc.output().startsWith('%PDF-')).toBe(true);
      expect(doc.internal.pageSize.getWidth()).toBeCloseTo(210, 0);
      expect(doc.internal.pageSize.getHeight()).toBeCloseTo(297, 0);
      expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);
    }
    expect(annual.result.rows).toHaveLength(60);
  }, 60000);

  it('fige exactement les résultats lors de la clôture de période', () => {
    const closedPeriod = {
      ...period,
      status: 'closed',
      snapshot: buildPeriodSnapshot({
        period,
        template: DEFAULT_TEMPLATE,
        courses: [course],
        classes: [dataset.classGroup],
        subjects: [dataset.subject],
        students,
        assessments,
        grades,
      }),
    };
    expect(isPeriodClosed(closedPeriod)).toBe(true);
    const resolved = resolvePeriodSheet({ period: closedPeriod, courseId: course.id, liveSheet: sheet });
    expect(resolved.source).toBe('snapshot');
    expect(resolved.sheet.rows).toEqual(sheet.rows);
    expect(resolved.sheet.statistics).toEqual(sheet.statistics);
  });
});
