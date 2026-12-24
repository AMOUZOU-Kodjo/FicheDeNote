import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import regularFontUrl from '@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf?url';
import boldFontUrl from '@expo-google-fonts/noto-sans/700Bold/NotoSans_700Bold.ttf?url';
import { ASSESSMENT_TYPE_LABELS, ASSESSMENT_TYPE_SHORT, FLAG_LABELS, GRADE_STATUS_LABELS, formatRank, formatScore } from '../config/labels.js';
import { EXPORT_THEME, rgb } from './theme.js';
import { DEFAULT_TEMPLATE, normalizeTemplate, templateColumns } from './template.js';
import { documentFilename, saveBlob } from './download.js';

const FONT_NAME = 'NotoSans';
const MARGIN = 14;

export function cellText(row, key, assessment = null) {
  if (key.startsWith('assessment:')) {
    const grade = row.grades?.[assessment?.id];
    if (!grade) return '—';
    if (grade.status && grade.status !== 'present') {
      if (grade.status === 'absent_unjustified') return '00,00';
      if (grade.status === 'absent_justified') return GRADE_STATUS_LABELS.absent_justified;
      if (grade.status === 'exempt') return GRADE_STATUS_LABELS.exempt;
    }
    if (grade.raw === null || grade.raw === undefined) return '—';
    return formatScore(grade.raw);
  }
  switch (key) {
    case 'rank':
      return formatRank(row.rank, row.mention);
    case 'name':
      return `${row.last_name} ${row.first_names}`.trim();
    case 'mc':
    case 'moyenne':
    case 'total':
      return formatScore(row[key]);
    case 'appreciation':
      return row.appreciation ?? '—';
    case 'flags':
      return row.flags.length === 0
        ? '—'
        : row.flags.map((flag) => FLAG_LABELS[flag] ?? flag).join(', ');
    default:
      return '';
  }
}

export function assessmentShortLabels(assessments = []) {
  const totals = {};
  for (const a of assessments) totals[a.type] = (totals[a.type] ?? 0) + 1;
  const seen = {};
  return Object.fromEntries(assessments.map((a) => {
    const short = ASSESSMENT_TYPE_SHORT[a.type] ?? (ASSESSMENT_TYPE_LABELS[a.type]?.slice(0, 1) ?? 'N');
    seen[a.type] = (seen[a.type] ?? 0) + 1;
    const label = totals[a.type] > 1 ? `${short}${seen[a.type]}` : short;
    return [a.id, label];
  }));
}

export function assessmentLabel(assessment, shortLabel) {
  const name = shortLabel || (assessment.label || ASSESSMENT_TYPE_LABELS[assessment.type] || 'Évaluation').trim();
  return `${name}\n/${assessment.max_score}`;
}

export function buildDocumentColumns(model, assessments = []) {
  const columns = templateColumns(model);
  if (!model.show_assessments) return columns;
  const nameIndex = columns.findIndex((column) => column.key === 'name');
  const insertAt = nameIndex >= 0 ? nameIndex + 1 : 0;
  const shortLabels = assessmentShortLabels(assessments);
  const assessmentColumns = assessments.map((assessment) => ({
    key: `assessment:${assessment.id}`,
    assessment,
    label: assessmentLabel(assessment, shortLabels[assessment.id]),
    numeric: true,
  }));
  return [...columns.slice(0, insertAt), ...assessmentColumns, ...columns.slice(insertAt)];
}

async function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunks = [];
  for (let index = 0; index < bytes.length; index += 0x8000) {
    chunks.push(String.fromCharCode(...bytes.subarray(index, index + 0x8000)));
  }
  return btoa(chunks.join(''));
}

const defaultFetchFont = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Font unavailable offline: ${url}`);
  return arrayBufferToBase64(await response.arrayBuffer());
};

async function embedUnicodeFonts(doc, fetchFont = defaultFetchFont) {
  const [regular, bold] = await Promise.all([fetchFont(regularFontUrl), fetchFont(boldFontUrl)]);
  doc.addFileToVFS('NotoSans-Regular.ttf', regular);
  doc.addFont('NotoSans-Regular.ttf', FONT_NAME, 'normal');
  doc.addFileToVFS('NotoSans-Bold.ttf', bold);
  doc.addFont('NotoSans-Bold.ttf', FONT_NAME, 'bold');
  doc.setFont(FONT_NAME, 'normal');
}

function drawPageHeader(doc, meta, template) {
  const width = doc.internal.pageSize.getWidth();
  const primary = rgb(EXPORT_THEME.primary);
  const content = rgb(EXPORT_THEME.baseContent);
  const muted = rgb(EXPORT_THEME.baseContent);
  let y = 14;

  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...primary);
  doc.text(template.header.school || meta.establishment || 'Carnet de notes', MARGIN, y);
  y += 6;

  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...content);
  const title = [meta.class_name, meta.subject_name, `Période ${meta.period_order}`]
    .filter(Boolean)
    .join(' — ');
  doc.text(title, MARGIN, y);
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...muted);
  doc.text(`Coefficient : ${meta.coefficient}   ·   ${meta.year_label ?? ''}`, MARGIN, y + 5);

  if (template.header.motto || template.header.mentions) {
    doc.text([template.header.motto, template.header.mentions].filter(Boolean).join('   ·   '), MARGIN, y + 10);
  }
  doc.setDrawColor(...rgb(EXPORT_THEME.base300));
  doc.setLineWidth(0.4);
  doc.line(MARGIN, y + 13, width - MARGIN, y + 13);
  return y + 20;
}

function drawStatistics(doc, sheet, template, startY, meta) {
  if (!template.show_statistics) return startY;
  const stats = sheet.statistics;
  const width = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = startY;
  if (y > pageHeight - 45) {
    doc.addPage();
    y = drawPageHeader(doc, meta, template);
  }

  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...rgb(EXPORT_THEME.primary));
  doc.text('Statistiques', MARGIN, y);
  y += 5;

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    theme: 'plain',
    styles: {
      font: FONT_NAME,
      fontSize: 8,
      textColor: rgb(EXPORT_THEME.baseContent),
      cellPadding: 1.2,
    },
    body: [
      [
        `Effectif : ${stats.effectif}`,
        `Évalués : ${stats.evalues}`,
        `Non classés : ${stats.non_classes}`,
        `Moyenne de classe : ${formatScore(stats.class_average)}`,
      ],
      [
        `Plus forte : ${formatScore(stats.highest)}`,
        `Plus faible : ${formatScore(stats.lowest)}`,
        `≥ 10 : ${stats.count_ge_10} (${formatScore(stats.rate_ge_10)} %)`,
        stats.brackets.map((bracket) => `${bracket.label} : ${bracket.count}`).join('  |  '),
      ],
    ],
    columnStyles: { 3: { cellWidth: width / 2 - MARGIN } },
  });
  return doc.lastAutoTable.finalY + 6;
}

function drawSignatures(doc, template, startY) {
  if (template.signatures.length === 0) return;
  const width = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = startY;
  if (y > pageHeight - 30) {
    doc.addPage();
    y = 40;
  } else {
    y += 8;
  }
  const columnWidth = (width - 2 * MARGIN) / template.signatures.length;
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
  template.signatures.forEach((label, index) => {
    const x = MARGIN + index * columnWidth;
    doc.text(label, x, y);
    doc.setDrawColor(...rgb(EXPORT_THEME.base300));
    doc.line(x, y + 14, x + columnWidth - 12, y + 14);
  });
}

/** Construit la fiche PDF A4 paysage à partir d'une fiche déjà calculée par le domaine. */
export async function buildPeriodPdf({ sheet, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const model = normalizeTemplate(template);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setProperties({ title: `Fiche ${[meta.class_name, meta.subject_name].filter(Boolean).join(' - ')}` });
  await embedUnicodeFonts(doc, fetchFont);

  const columns = buildDocumentColumns(model, meta.assessments ?? []);
  const width = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const startY = 34;

  autoTable(doc, {
    startY,
    margin: { top: startY, bottom: 20, left: MARGIN, right: MARGIN },
    head: [columns.map((column) => column.label)],
    body: sheet.rows.map((row) => columns.map((column) => cellText(row, column.key, column.assessment))),
    theme: 'grid',
    styles: {
      font: FONT_NAME,
      fontSize: 8.5,
      textColor: rgb(EXPORT_THEME.baseContent),
      lineColor: rgb(EXPORT_THEME.base300),
      lineWidth: 0.2,
      cellPadding: 1.8,
    },
    headStyles: {
      fillColor: rgb(EXPORT_THEME.primary),
      textColor: rgb(EXPORT_THEME.base100),
      fontStyle: 'bold',
      halign: 'center',
    },
    alternateRowStyles: { fillColor: rgb(EXPORT_THEME.base200) },
    columnStyles: Object.fromEntries(
      columns.map((column) => [
        column.key,
        {
          halign: column.numeric ? 'right' : column.key === 'rank' ? 'center' : 'left',
          cellWidth: column.key === 'name' ? 42 : column.key.startsWith('assessment:') ? 16 : 'auto',
          overflow: 'linebreak',
        },
      ]),
    ),
    didDrawPage: () => drawPageHeader(doc, meta, model),
  });

  let y = doc.lastAutoTable.finalY + 6;
  if (sheet.diagnostics.length > 0) {
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...rgb(EXPORT_THEME.warning));
    doc.text(`${sheet.diagnostics.length} anomalie(s) de saisie signalée(s).`, MARGIN, y);
    y += 5;
  }

  y = drawStatistics(doc, sheet, model, y, meta);
  drawSignatures(doc, model, y);

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
    doc.text(`Page ${page} / ${pages}`, width - MARGIN, pageHeight - 8, { align: 'right' });
  }
  return doc;
}

export async function exportPeriodPdf({ sheet, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const doc = await buildPeriodPdf({ sheet, meta, template, fetchFont });
  saveBlob(doc.output('blob'), documentFilename({ ...meta, prefix: 'fiche-notes' }, 'pdf'));
}

function drawSimpleHeader(doc, title, subtitle, template, meta) {
  const primary = rgb(EXPORT_THEME.primary);
  let y = 14;
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...primary);
  doc.text(template.header.school || meta.establishment || 'Carnet de notes', MARGIN, y);
  y += 6;
  doc.setFontSize(10);
  doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
  doc.text(title, MARGIN, y);
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8.5);
  doc.text(subtitle, MARGIN, y + 5);
  if (template.header.motto || template.header.mentions) {
    doc.text([template.header.motto, template.header.mentions].filter(Boolean).join('   ·   '), MARGIN, y + 10);
  }
  doc.setDrawColor(...rgb(EXPORT_THEME.base300));
  doc.line(MARGIN, y + 13, doc.internal.pageSize.getWidth() - MARGIN, y + 13);
  return y + 20;
}

export async function buildAnnualPdf({ annual, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const model = normalizeTemplate(template);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  await embedUnicodeFonts(doc, fetchFont);
  const periods = annual?.periods ?? [];
  const startY = 34;
  const header = ['Rang', 'Élève', ...periods.map((p) => `P${p.order}`), 'Moyenne annuelle', 'Appréciation', 'Mention'];
  const body = (annual?.result?.rows ?? []).map((row) => [
    formatRank(row.rank, row.mention),
    `${row.last_name} ${row.first_names}`.trim(),
    ...periods.map((p) => {
      const periodSheet = annual?.sheets?.find((s) => s.period_id === p.id);
      const periodRow = periodSheet?.rows?.find((r) => r.student_id === row.student_id);
      return formatScore(periodRow?.moyenne ?? null);
    }),
    formatScore(row.moyenne),
    row.appreciation ?? '—',
    row.incomplete ? 'Incomplète' : '—',
  ]);
  const title = [meta.class_name, meta.subject_name, 'Récapitulatif annuel'].filter(Boolean).join(' — ');
  const subtitle = [meta.year_label, `Coefficient : ${meta.coefficient ?? 1}`].filter(Boolean).join('   ·   ');
  autoTable(doc, {
    startY,
    margin: { top: startY, bottom: 20, left: MARGIN, right: MARGIN },
    head: [header],
    body,
    theme: 'grid',
    styles: { font: FONT_NAME, fontSize: 8.5, textColor: rgb(EXPORT_THEME.baseContent), lineColor: rgb(EXPORT_THEME.base300), lineWidth: 0.2, cellPadding: 1.8 },
    headStyles: { fillColor: rgb(EXPORT_THEME.primary), textColor: rgb(EXPORT_THEME.base100), fontStyle: 'bold', halign: 'center' },
    alternateRowStyles: { fillColor: rgb(EXPORT_THEME.base200) },
    didDrawPage: () => drawSimpleHeader(doc, title, subtitle, model, meta),
  });
  let y = (doc.lastAutoTable?.finalY ?? startY) + 8;
  if (model.show_statistics) {
    const stats = annual?.result?.statistics;
    doc.setFont(FONT_NAME, 'bold'); doc.setFontSize(9.5); doc.setTextColor(...rgb(EXPORT_THEME.primary));
    doc.text('Statistiques', MARGIN, y);
    doc.setFont(FONT_NAME, 'normal'); doc.setFontSize(8.5); doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
    doc.text(`Effectif : ${stats?.effectif ?? 0}   ·   Évalués : ${stats?.evalues ?? 0}   ·   Moyenne : ${formatScore(stats?.class_average)}   ·   ≥10 : ${stats?.count_ge_10 ?? 0}`, MARGIN, y + 5);
    y += 10;
  }
  drawSignatures(doc, model, y);
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) { doc.setPage(page); doc.setFont(FONT_NAME,'normal'); doc.setFontSize(8); doc.setTextColor(...rgb(EXPORT_THEME.baseContent)); doc.text(`Page ${page} / ${pages}`, doc.internal.pageSize.getWidth()-MARGIN, doc.internal.pageSize.getHeight()-8,{align:'right'}); }
  return doc;
}

export async function exportAnnualPdf({ annual, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const doc = await buildAnnualPdf({ annual, meta, template, fetchFont });
  saveBlob(doc.output('blob'), documentFilename({ ...meta, prefix: 'recap-annuel' }, 'pdf'));
}

export async function buildStudentPdf({ annual, sheet, student, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const model = normalizeTemplate(template);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  await embedUnicodeFonts(doc, fetchFont);
  const title = `Relevé individuel — ${student?.last_name ?? ''} ${student?.first_names ?? ''}`.trim();
  const subtitle = [meta.class_name, meta.subject_name, meta.year_label].filter(Boolean).join('   ·   ');
  let y = drawSimpleHeader(doc, title, subtitle, model, meta);
  const periods = annual?.periods ?? [];
  const row = annual?.result?.rows?.find((r) => r.student_id === student?.id);
  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    head: [['Période', 'Moyenne', 'Rang', 'Appréciation']],
    body: periods.map((p) => {
      const periodSheet = annual?.sheets?.find((s) => s.period_id === p.id);
      const periodRow = periodSheet?.rows?.find((r) => r.student_id === student?.id);
      return [`Période ${p.order}`, formatScore(periodRow?.moyenne), formatRank(periodRow?.rank, periodRow?.mention), periodRow?.appreciation ?? '—'];
    }).concat([['Annuel', formatScore(row?.moyenne), formatRank(row?.rank, row?.mention), row?.appreciation ?? '—']]),
    theme: 'grid',
    styles: { font: FONT_NAME, fontSize: 9, textColor: rgb(EXPORT_THEME.baseContent), lineColor: rgb(EXPORT_THEME.base300) },
    headStyles: { fillColor: rgb(EXPORT_THEME.primary), textColor: rgb(EXPORT_THEME.base100), fontStyle: 'bold' },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;
  if (sheet) {
    doc.setFont(FONT_NAME,'bold'); doc.setFontSize(9.5); doc.setTextColor(...rgb(EXPORT_THEME.primary));
    doc.text(`Détail période ${meta.period_order}`, MARGIN, y); y += 4;
    autoTable(doc, { startY: y, margin: { left: MARGIN, right: MARGIN }, head:[['Évaluation','Note','Barème']], body:(meta.assessments ?? []).map((a)=>{ const g=sheet.rows.find((r)=>r.student_id===student?.id)?.grades?.[a.id]; return [a.label || a.type, g?.raw==null? (g?.status && g.status!=='present' ? (GRADE_STATUS_LABELS[g.status] ?? '—') : '—') : formatScore(g.raw), String(a.max_score)]; }), theme:'grid', styles:{font:FONT_NAME,fontSize:8.5,textColor:rgb(EXPORT_THEME.baseContent),lineColor:rgb(EXPORT_THEME.base300)}, headStyles:{fillColor:rgb(EXPORT_THEME.primary),textColor:rgb(EXPORT_THEME.base100)} });
  }
  drawSignatures(doc, model, (doc.lastAutoTable?.finalY ?? y) + 8);
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) { doc.setPage(page); doc.setFont(FONT_NAME,'normal'); doc.setFontSize(8); doc.setTextColor(...rgb(EXPORT_THEME.baseContent)); doc.text(`Page ${page} / ${pages}`, doc.internal.pageSize.getWidth()-MARGIN, doc.internal.pageSize.getHeight()-8,{align:'right'}); }
  return doc;
}

export async function exportStudentPdf({ annual, sheet, student, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const doc = await buildStudentPdf({ annual, sheet, student, meta, template, fetchFont });
  saveBlob(doc.output('blob'), documentFilename({ ...meta, prefix: 'releve-individuel', student_name: `${student?.last_name ?? ''}-${student?.first_names ?? ''}` }, 'pdf'));
}

export async function buildStatisticsPdf({ sheet, annual, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const model = normalizeTemplate(template);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  await embedUnicodeFonts(doc, fetchFont);
  const title = [meta.class_name, meta.subject_name, `Rapport statistique — période ${meta.period_order}`].filter(Boolean).join(' — ');
  let y = drawSimpleHeader(doc, title, [meta.year_label].filter(Boolean).join('   ·   '), model, meta);
  y = drawStatistics(doc, sheet, model, y, meta);
  if (annual?.result?.statistics) {
    doc.setFont(FONT_NAME,'bold'); doc.setFontSize(9.5); doc.setTextColor(...rgb(EXPORT_THEME.primary)); doc.text('Synthèse annuelle', MARGIN, y);
    const s = annual.result.statistics;
    doc.setFont(FONT_NAME,'normal'); doc.setFontSize(8.5); doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
    doc.text(`Effectif : ${s.effectif}   ·   Évalués : ${s.evalues}   ·   Moyenne annuelle : ${formatScore(s.class_average)}`, MARGIN, y+5);
  }
  drawSignatures(doc, model, y + 14);
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) { doc.setPage(page); doc.setFont(FONT_NAME,'normal'); doc.setFontSize(8); doc.setTextColor(...rgb(EXPORT_THEME.baseContent)); doc.text(`Page ${page} / ${pages}`, doc.internal.pageSize.getWidth()-MARGIN, doc.internal.pageSize.getHeight()-8,{align:'right'}); }
  return doc;
}

export async function exportStatisticsPdf({ sheet, annual, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const doc = await buildStatisticsPdf({ sheet, annual, meta, template, fetchFont });
  saveBlob(doc.output('blob'), documentFilename({ ...meta, prefix: 'rapport-statistique' }, 'pdf'));
}
