import ExcelJS from 'exceljs';
import { EXPORT_THEME, argb } from './theme.js';
import { DEFAULT_TEMPLATE, FALLBACK_SCHOOL_NAME, normalizeTemplate } from './template.js';
import { buildDocumentColumns, cellText } from './pdf.js';
import { documentFilename, saveBlob } from './download.js';

const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function styleHeaderRow(row) {
  row.height = 26;
  row.eachCell((cell) => {
    cell.font = { name: 'Noto Sans', bold: true, size: 10, color: { argb: argb(EXPORT_THEME.base100) } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(EXPORT_THEME.primary) } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: argb(EXPORT_THEME.base300) } },
      bottom: { style: 'thin', color: { argb: argb(EXPORT_THEME.base300) } },
      left: { style: 'thin', color: { argb: argb(EXPORT_THEME.base300) } },
      right: { style: 'thin', color: { argb: argb(EXPORT_THEME.base300) } },
    };
  });
}

/** Construit le classeur : feuille des notes et feuille des statistiques. */
export function buildPeriodWorkbook({ sheet, meta = {}, template = DEFAULT_TEMPLATE }) {
  const model = normalizeTemplate(template);
  const columns = buildDocumentColumns(model, meta.assessments ?? []);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Carnet de notes';
  workbook.created = new Date();

  const notes = workbook.addWorksheet('Notes', { views: [{ state: 'frozen', ySplit: 5 }] });
  const school = model.header.school || meta.establishment || FALLBACK_SCHOOL_NAME;
  notes.addRow([school]);
  notes.addRow([[meta.class_name, meta.subject_name, `Période ${meta.period_order}`].filter(Boolean).join(' — ')]);
  notes.addRow([`Coefficient : ${meta.coefficient}`, meta.year_label ?? '']);
  if (model.header.motto || model.header.mentions) {
    notes.addRow([[model.header.motto, model.header.mentions].filter(Boolean).join('   ·   ')]);
  } else {
    notes.addRow([]);
  }
  for (let rowNumber = 1; rowNumber <= 4; rowNumber += 1) {
    const cell = notes.getRow(rowNumber).getCell(1);
    cell.font = { name: 'Noto Sans', bold: rowNumber <= 2, size: rowNumber === 1 ? 13 : 10, color: { argb: argb(EXPORT_THEME.baseContent) } };
  }

  const header = notes.addRow(columns.map((column) => column.label));
  styleHeaderRow(header);

  for (const row of sheet.rows) {
    const values = columns.map((column) => {
      if (column.key.startsWith('assessment:')) {
        const grade = row.grades?.[column.assessment?.id];
        if (!grade) return null;
        if (grade.status && grade.status !== 'present') {
          if (grade.status === 'absent_unjustified') return 0;
          return cellText(row, column.key, column.assessment);
        }
        return grade.raw === null || grade.raw === undefined ? null : Number(grade.raw);
      }
      return column.numeric ? (row[column.key] ?? null) : cellText(row, column.key, column.assessment);
    });
    const excelRow = notes.addRow(values);
    excelRow.height = 20;
    excelRow.eachCell((cell, index) => {
      const column = columns[index - 1];
      cell.font = { name: 'Noto Sans', size: 10, color: { argb: argb(EXPORT_THEME.baseContent) } };
      cell.alignment = { vertical: 'middle', horizontal: column.numeric ? 'right' : column.key === 'rank' ? 'center' : 'left' };
      if (column.numeric) cell.numFmt = '0.00';
      cell.border = {
        bottom: { style: 'hair', color: { argb: argb(EXPORT_THEME.base300) } },
      };
    });
  }

  columns.forEach((column, index) => {
    const width = column.key === 'name' ? 32 : column.key === 'flags' ? 24 : column.key.startsWith('assessment:') ? 12 : 14;
    notes.getColumn(index + 1).width = width;
  });

  if (sheet.diagnostics.length > 0) {
    notes.addRow([]);
    const warning = notes.addRow([`${sheet.diagnostics.length} anomalie(s) de saisie signalée(s).`]);
    warning.getCell(1).font = { name: 'Noto Sans', size: 9, color: { argb: argb(EXPORT_THEME.warning) } };
  }

  const stats = sheet.statistics;
  const summary = workbook.addWorksheet('Statistiques');
  summary.addRow(['Statistiques']).getCell(1).font = {
    name: 'Noto Sans', bold: true, size: 12, color: { argb: argb(EXPORT_THEME.primary) },
  };
  const metrics = [
    ['Effectif', stats.effectif],
    ['Évalués', stats.evalues],
    ['Non classés', stats.non_classes],
    ['Moyenne de classe', stats.class_average],
    ['Plus forte', stats.highest],
    ['Plus faible', stats.lowest],
    ['Nombre ≥ 10', stats.count_ge_10],
    ['Taux ≥ 10 (%)', stats.rate_ge_10],
  ];
  for (const [label, value] of metrics) {
    const row = summary.addRow([label, value]);
    row.getCell(1).font = { name: 'Noto Sans', bold: true, color: { argb: argb(EXPORT_THEME.baseContent) } };
    row.getCell(2).font = { name: 'Noto Sans', color: { argb: argb(EXPORT_THEME.baseContent) } };
    if (typeof value === 'number') row.getCell(2).numFmt = '0.00';
  }

  summary.addRow([]);
  const bracketsHeader = summary.addRow(['Tranche', 'Effectif']);
  styleHeaderRow(bracketsHeader);
  for (const bracket of stats.brackets) {
    summary.addRow([bracket.label, bracket.count]);
  }

  const sexes = Object.entries(stats.by_sex ?? {});
  if (sexes.length > 0) {
    summary.addRow([]);
    const sexHeader = summary.addRow(['Sexe', 'Évalués', 'Moyenne']);
    styleHeaderRow(sexHeader);
    for (const [sex, entry] of sexes) {
      const row = summary.addRow([sex, entry.evalues, entry.average]);
      row.getCell(3).numFmt = '0.00';
    }
  }

  summary.getColumn(1).width = 24;
  summary.getColumn(2).width = 16;
  summary.getColumn(3).width = 16;
  return workbook;
}

export async function exportPeriodExcel({ sheet, meta = {}, template = DEFAULT_TEMPLATE }) {
  const workbook = buildPeriodWorkbook({ sheet, meta, template });
  const buffer = await workbook.xlsx.writeBuffer();
  saveBlob(new Blob([buffer], { type: MIME_XLSX }), documentFilename({ ...meta, prefix: 'fiche-notes' }, 'xlsx'));
}

export function buildAnnualWorkbook({ annual, meta = {}, template = DEFAULT_TEMPLATE }) {
  const model = normalizeTemplate(template);
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Récapitulatif annuel', { views: [{ state: 'frozen', ySplit: 4 }] });
  ws.addRow([model.header.school || meta.establishment || FALLBACK_SCHOOL_NAME]);
  ws.addRow([[meta.class_name, meta.subject_name, 'Récapitulatif annuel'].filter(Boolean).join(' — ')]);
  ws.addRow([meta.year_label ?? '']);
  ws.addRow([]);
  const periods = annual?.periods ?? [];
  const header = ws.addRow(['Rang', 'Élève', ...periods.map((p) => `P${p.order}`), 'Moyenne annuelle', 'Appréciation', 'Mention']);
  styleHeaderRow(header);
  for (const row of annual?.result?.rows ?? []) {
    const periodValues = periods.map((p) => {
      const periodSheet = annual?.sheets?.find((s) => s.period_id === p.id);
      const periodRow = periodSheet?.rows?.find((r) => r.student_id === row.student_id);
      return periodRow?.moyenne ?? null;
    });
    const r = ws.addRow([row.rank ? `${row.rank}${row.rank===1?'er':'e'}${row.mention ? ' '+row.mention : ''}` : 'Non classé', `${row.last_name} ${row.first_names}`.trim(), ...periodValues, row.moyenne, row.appreciation ?? '—', row.incomplete ? 'Incomplète' : '']);
    r.eachCell((cell, idx) => { cell.alignment = { vertical:'middle', horizontal: idx<=2 ? (idx===1?'center':'left') : (idx <= 2+periods.length+1 ? 'right':'left') }; if (typeof cell.value === 'number') cell.numFmt='0.00'; });
  }
  ws.getColumn(1).width=10; ws.getColumn(2).width=32;
  return workbook;
}

export async function exportAnnualExcel(payload) {
  const workbook = buildAnnualWorkbook(payload);
  const buffer = await workbook.xlsx.writeBuffer();
  saveBlob(new Blob([buffer], { type: MIME_XLSX }), documentFilename({ ...payload.meta, prefix: 'recap-annuel' }, 'xlsx'));
}

export function buildStudentWorkbook({ annual, sheet, student, meta = {}, template = DEFAULT_TEMPLATE }) {
  const model = normalizeTemplate(template);
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Relevé individuel');
  ws.addRow([model.header.school || meta.establishment || FALLBACK_SCHOOL_NAME]);
  ws.addRow([`Relevé individuel — ${student?.last_name ?? ''} ${student?.first_names ?? ''}`.trim()]);
  ws.addRow([[meta.class_name, meta.subject_name, meta.year_label].filter(Boolean).join(' — ')]);
  ws.addRow([]);
  const head = ws.addRow(['Période','Moyenne','Rang','Appréciation']); styleHeaderRow(head);
  const periods = annual?.periods ?? [];
  for (const p of periods) {
    const periodSheet = annual?.sheets?.find((s)=>s.period_id===p.id);
    const row = periodSheet?.rows?.find((r)=>r.student_id===student?.id);
    ws.addRow([`Période ${p.order}`, row?.moyenne ?? null, row ? (row.rank ? `${row.rank}${row.rank===1?'er':'e'}${row.mention?' '+row.mention:''}`:'Non classé') : '—', row?.appreciation ?? '—']);
  }
  const annualRow = annual?.result?.rows?.find((r)=>r.student_id===student?.id);
  ws.addRow(['Annuel', annualRow?.moyenne ?? null, annualRow?.rank ? `${annualRow.rank}${annualRow.rank===1?'er':'e'}${annualRow.mention?' '+annualRow.mention:''}` : 'Non classé', annualRow?.appreciation ?? '—']);
  ws.getColumn(1).width=18; ws.getColumn(2).width=12; ws.getColumn(3).width=14; ws.getColumn(4).width=20;
  return workbook;
}

export async function exportStudentExcel(payload) {
  const workbook = buildStudentWorkbook(payload);
  const buffer = await workbook.xlsx.writeBuffer();
  const student = payload.student;
  saveBlob(new Blob([buffer], { type: MIME_XLSX }), documentFilename({ ...payload.meta, prefix: 'releve-individuel', student_name: `${student?.last_name ?? ''}-${student?.first_names ?? ''}` }, 'xlsx'));
}

export async function exportStatisticsExcel({ sheet, annual, meta = {}, template = DEFAULT_TEMPLATE }) {
  const workbook = buildPeriodWorkbook({ sheet, meta, template });
  if (annual?.result?.statistics) {
    const ws = workbook.addWorksheet('Synthèse annuelle');
    const s = annual.result.statistics;
    ws.addRow(['Synthèse annuelle']).getCell(1).font={name:'Noto Sans',bold:true,size:12,color:{argb:argb(EXPORT_THEME.primary)}};
    [['Effectif',s.effectif],['Évalués',s.evalues],['Moyenne annuelle',s.class_average],['Plus forte',s.highest],['Plus faible',s.lowest],['≥ 10',s.count_ge_10]].forEach(([k,v])=>{ const r=ws.addRow([k,v]); if(typeof v==='number') r.getCell(2).numFmt='0.00'; });
    ws.getColumn(1).width=24; ws.getColumn(2).width=14;
  }
  const buffer = await workbook.xlsx.writeBuffer();
  saveBlob(new Blob([buffer], { type: MIME_XLSX }), documentFilename({ ...meta, prefix: 'rapport-statistique' }, 'xlsx'));
}
