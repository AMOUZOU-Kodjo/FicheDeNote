import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { GRADE_STATUSES, computePeriodSheet } from '../../domain/index.js';
import { buildPeriodWorkbook } from '../excel.js';
import { buildAnnualPdf, buildPeriodPdf, buildStatisticsPdf, buildStudentPdf, cellText } from '../pdf.js';
import { DEFAULT_TEMPLATE } from '../template.js';

const referenceSheet = computePeriodSheet({
  course: { id: 'c1', class_id: 'cl1', coefficient: 4, formula: 'default' },
  period: { id: 'p1', order: 1, weight: 1 },
  students: [
    { id: 's1', class_id: 'cl1', last_name: 'A', first_names: 'A', sex: 'M' },
    { id: 's2', class_id: 'cl1', last_name: 'B', first_names: 'B', sex: 'F' },
    { id: 's3', class_id: 'cl1', last_name: 'C', first_names: 'C', sex: 'F' },
    { id: 's4', class_id: 'cl1', last_name: 'D', first_names: 'D', sex: 'M' },
    { id: 's5', class_id: 'cl1', last_name: 'Kpatcha', first_names: 'Ɖɛɔŋ', sex: 'F' },
  ],
  assessments: [
    { id: 'i1', course_id: 'c1', period_id: 'p1', type: 'interrogation', max_score: 20 },
    { id: 'i2', course_id: 'c1', period_id: 'p1', type: 'interrogation', max_score: 20 },
    { id: 'd1', course_id: 'c1', period_id: 'p1', type: 'devoir', max_score: 20 },
    { id: 'c1a', course_id: 'c1', period_id: 'p1', type: 'composition', max_score: 20 },
  ],
  grades: [
    ['i1', 's1', 14, 'present'], ['i2', 's1', 16, 'present'], ['d1', 's1', 13, 'present'], ['c1a', 's1', 15, 'present'],
    ['i1', 's2', 10, 'present'], ['i2', 's2', 12, 'present'], ['d1', 's2', 12, 'present'], ['c1a', 's2', 10.5, 'present'],
    ['i1', 's3', 10, 'present'], ['i2', 's3', 12, 'present'], ['d1', 's3', 12, 'present'], ['c1a', 's3', 10.5, 'present'],
    ['i1', 's4', 8, 'present'], ['i2', 's4', null, GRADE_STATUSES.ABSENT_UNJUSTIFIED], ['d1', 's4', 9, 'present'], ['c1a', 's4', 7, 'present'],
  ].map(([assessment_id, student_id, value, status]) => ({ assessment_id, student_id, value, status })),
});

const meta = {
  class_name: '6e A',
  subject_name: 'Mathématiques',
  period_order: 1,
  year_label: '2026-2027',
  coefficient: 4,
  establishment: 'Lycée de Lomé',
};

const fetchLocalFont = async (url) => {
  const file = url.includes('700Bold')
    ? 'node_modules/@expo-google-fonts/noto-sans/700Bold/NotoSans_700Bold.ttf'
    : 'node_modules/@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf';
  return (await readFile(file)).toString('base64');
};

describe('exports de documents hors ligne', () => {
  it('génère un classeur Excel avec notes numériques et feuille de statistiques', async () => {
    const workbook = buildPeriodWorkbook({ sheet: referenceSheet, meta, template: DEFAULT_TEMPLATE });
    const buffer = await workbook.xlsx.writeBuffer();
    const reloaded = new ExcelJS.Workbook();
    await reloaded.xlsx.load(buffer);

    expect(reloaded.worksheets.map((ws) => ws.name)).toEqual(['Notes', 'Statistiques']);
    const notes = reloaded.getWorksheet('Notes');
    expect(notes.getRow(5).values.slice(1, 8)).toEqual(['Rang', 'Élève', 'MC', 'Moyenne', 'Total', 'Appréciation', 'Mentions']);
    expect(notes.getRow(6).getCell(1).value).toBe('1er');
    expect(notes.getRow(6).getCell(2).value).toBe('A A');
    expect(typeof notes.getRow(6).getCell(4).value).toBe('number');
    expect(notes.getRow(6).getCell(4).value).toBe(14.5);
    expect(notes.getRow(6).getCell(5).value).toBe(58);
    expect(notes.getRow(10).getCell(2).value).toBe('Kpatcha Ɖɛɔŋ');

    const stats = reloaded.getWorksheet('Statistiques');
    expect(stats.getCell('A2').value).toBe('Effectif');
    expect(stats.getCell('B2').value).toBe(5);
  });

  it('applique les colonnes visibles et renommées du modèle', async () => {
    const template = {
      ...DEFAULT_TEMPLATE,
      columns: { ...DEFAULT_TEMPLATE.columns, moyenne: 'Moyenne /20' },
      visible_columns: ['name', 'moyenne'],
    };
    const workbook = buildPeriodWorkbook({ sheet: referenceSheet, meta, template });
    const buffer = await workbook.xlsx.writeBuffer();
    const reloaded = new ExcelJS.Workbook();
    await reloaded.xlsx.load(buffer);
    expect(reloaded.getWorksheet('Notes').getRow(5).values.slice(1, 3)).toEqual(['Élève', 'Moyenne /20']);
  });

  it('génère un PDF A4 portrait avec en-tête professionnel et police Unicode Noto Sans embarquée', async () => {
    const doc = await buildPeriodPdf({ sheet: referenceSheet, meta, fetchFont: fetchLocalFont });
    const pdf = doc.output();
    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(pdf).toContain('NotoSans');
    expect(doc.internal.pageSize.getWidth()).toBeCloseTo(210, 0);
    expect(doc.internal.pageSize.getHeight()).toBeCloseTo(297, 0);
    expect(doc.getNumberOfPages()).toBe(1);
    expect(cellText(referenceSheet.rows[0], 'name')).toBe('A A');
  }, 30000);

  it('génère les autres documents en A4 portrait', async () => {
    const annual = {
      periods: [{ id: 'p1', order: 1 }],
      sheets: [referenceSheet],
      result: { rows: referenceSheet.rows, statistics: referenceSheet.statistics },
    };
    for (const doc of await Promise.all([
      buildAnnualPdf({ annual, meta, fetchFont: fetchLocalFont }),
      buildStudentPdf({ annual, sheet: referenceSheet, student: referenceSheet.rows[0], meta, fetchFont: fetchLocalFont }),
      buildStatisticsPdf({ sheet: referenceSheet, annual, meta, fetchFont: fetchLocalFont }),
    ])) {
      expect(doc.internal.pageSize.getWidth()).toBeCloseTo(210, 0);
      expect(doc.internal.pageSize.getHeight()).toBeCloseTo(297, 0);
      expect(doc.output().startsWith('%PDF-')).toBe(true);
    }
  }, 30000);
});
