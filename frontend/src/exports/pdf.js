import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import regularFontUrl from '@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf?url';
import boldFontUrl from '@expo-google-fonts/noto-sans/700Bold/NotoSans_700Bold.ttf?url';
import { ASSESSMENT_TYPE_LABELS, ASSESSMENT_TYPE_SHORT, FLAG_LABELS, GRADE_STATUS_LABELS, formatRank, formatScore } from '../config/labels.js';
import { EXPORT_THEME, rgb } from './theme.js';
import { DEFAULT_TEMPLATE, normalizeTemplate, templateColumns } from './template.js';
import { documentFilename, saveBlob } from './download.js';

const FONT_NAME = 'NotoSans';
const MARGIN = 12;
const PAGE_WIDTH = 297;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;
const BODY_START_Y = 39;

const COLUMN_WEIGHTS = Object.freeze({
  rank: 10,
  name: 55,
  mc: 15,
  moyenne: 17,
  total: 15,
  appreciation: 34,
  flags: 28,
});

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

function newLandscapeDoc(title) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  if (title) doc.setProperties({ title });
  return doc;
}

function fitFontSize(doc, text, maxWidth, startSize, minSize = 7) {
  for (let size = startSize; size >= minSize; size -= 0.5) {
    doc.setFontSize(size);
    if (doc.getTextWidth(text) <= maxWidth) return size;
  }
  return minSize;
}

function drawEmblem(doc, template, x, y) {
  const primary = rgb(EXPORT_THEME.primary);
  const white = rgb(EXPORT_THEME.base100);
  const logo = template.header.logo;
  if (typeof logo === 'string' && /^data:image\/(png|jpeg);base64,/.test(logo)) {
    const format = logo.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    try {
      doc.addImage(logo, format, x, y, 14, 14);
      return;
    } catch {
      // Logo illisible : repli sur le monogramme institutionnel.
    }
  }
  doc.setFillColor(...primary);
  doc.roundedRect(x, y, 14, 14, 2, 2, 'F');
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...white);
  doc.text('CN', x + 7, y + 9, { align: 'center' });
}

function drawInfoBox(doc, meta) {
  const width = 62;
  const x = PAGE_WIDTH - MARGIN - width;
  const y = 7;
  const h = 17;
  doc.setFillColor(...rgb(EXPORT_THEME.base200));
  doc.setDrawColor(...rgb(EXPORT_THEME.base300));
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, width, h, 1.5, 1.5, 'FD');
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
  const lines = [
    ['Année scolaire', meta.year_label ?? '—'],
    ['Période', meta.period_order != null ? `Période ${meta.period_order}` : '—'],
    ['Coefficient', meta.coefficient != null ? String(meta.coefficient) : '—'],
  ];
  lines.forEach(([label, value], index) => {
    const lineY = y + 4.6 + index * 4.6;
    doc.text(`${label} :`, x + 3, lineY);
    doc.setFont(FONT_NAME, 'bold');
    doc.text(String(value), x + width - 3, lineY, { align: 'right', maxWidth: 36 });
    doc.setFont(FONT_NAME, 'normal');
  });
}

function drawPageHeader(doc, meta, template, title) {
  const primary = rgb(EXPORT_THEME.primary);
  const content = rgb(EXPORT_THEME.baseContent);

  // Bandeau supérieur et bloc d'identité de l'établissement.
  doc.setFillColor(...primary);
  doc.rect(0, 0, PAGE_WIDTH, 3.5, 'F');
  drawEmblem(doc, template, MARGIN, 7);

  const textX = MARGIN + 18;
  const maxTitleWidth = PAGE_WIDTH - MARGIN - 66 - textX;
  const school = template.header.school || meta.establishment || 'Carnet de notes';
  doc.setFont(FONT_NAME, 'bold');
  fitFontSize(doc, school, maxTitleWidth, 12.5);
  doc.setTextColor(...primary);
  doc.text(school, textX, 12.5);

  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...content);
  const secondary = [template.header.motto, template.header.mentions].filter(Boolean).join('   ·   ');
  if (secondary) doc.text(secondary, textX, 18, { maxWidth: maxTitleWidth });

  drawInfoBox(doc, meta);

  // Bandeau de titre du document.
  const barY = 26.5;
  doc.setFillColor(...primary);
  doc.rect(MARGIN, barY, CONTENT_WIDTH, 9, 'F');
  doc.setFont(FONT_NAME, 'bold');
  doc.setTextColor(...rgb(EXPORT_THEME.base100));
  fitFontSize(doc, title, CONTENT_WIDTH - 8, 10.5, 8);
  doc.text(title, MARGIN + CONTENT_WIDTH / 2, barY + 6, { align: 'center' });

  doc.setDrawColor(...rgb(EXPORT_THEME.base300));
  doc.setLineWidth(0.4);
  doc.line(MARGIN, barY + 11, PAGE_WIDTH - MARGIN, barY + 11);
  return BODY_START_Y;
}

function drawFooter(doc, pageNumber, totalPages) {
  const y = doc.internal.pageSize.getHeight() - 8;
  doc.setDrawColor(...rgb(EXPORT_THEME.base300));
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y - 4, PAGE_WIDTH - MARGIN, y - 4);
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
  doc.text('Carnet de notes des enseignants', MARGIN, y);
  doc.text(`Page ${pageNumber} / ${totalPages}`, PAGE_WIDTH - MARGIN, y, { align: 'right' });
}

function tableColumnStyles(columns, { assessmentWidth = 16 } = {}) {
  const weights = columns.map((column) => (
    column.key.startsWith('assessment:')
      ? assessmentWidth
      : (COLUMN_WEIGHTS[column.key] ?? 22)
  ));
  const rawSum = weights.reduce((sum, weight) => sum + weight, 0);
  const scale = Math.min(1, CONTENT_WIDTH / rawSum);
  const scaled = weights.map((weight) => Math.max(9.5, weight * scale));
  const total = scaled.reduce((sum, width) => sum + width, 0);
  return Object.fromEntries(columns.map((column, index) => [
    column.key,
    {
      cellWidth: (scaled[index] / total) * CONTENT_WIDTH,
      halign: column.numeric ? 'right' : column.key === 'rank' ? 'center' : 'left',
      valign: 'middle',
      overflow: 'linebreak',
    },
  ]));
}

function boldKeyStyles(columns, keys) {
  return (data) => {
    if (data.section !== 'body') return;
    const key = columns[data.column.index]?.key;
    if (keys.includes(key)) data.cell.styles.fontStyle = 'bold';
  };
}

function drawStatCard(doc, label, value, x, y, width, height) {
  doc.setFillColor(...rgb(EXPORT_THEME.base200));
  doc.setDrawColor(...rgb(EXPORT_THEME.base300));
  doc.setLineWidth(0.25);
  doc.roundedRect(x, y, width, height, 1.2, 1.2, 'FD');
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
  doc.text(label, x + 3, y + 4.5, { maxWidth: width - 6 });
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(10);
  fitFontSize(doc, String(value), width - 6, 10, 7.5);
  doc.text(String(value), x + 3, y + 9.5, { maxWidth: width - 6 });
}

function drawStatistics(doc, sheet, template, startY) {
  if (!template.show_statistics) return startY;
  const stats = sheet.statistics;
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = startY;
  if (y > pageHeight - 42) {
    doc.addPage();
    y = BODY_START_Y;
  }

  doc.setFillColor(...rgb(EXPORT_THEME.primary));
  doc.rect(MARGIN, y, 2, 5, 'F');
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...rgb(EXPORT_THEME.primary));
  doc.text('STATISTIQUES DE LA CLASSE', MARGIN + 4, y + 4);
  y += 7;

  const gap = 2.5;
  const cardWidth = (CONTENT_WIDTH - 3 * gap) / 4;
  const cardHeight = 12;
  const cards = [
    ['Effectif', stats.effectif],
    ['Évalués', stats.evalues],
    ['Moyenne de classe', formatScore(stats.class_average)],
    ['Réussite (≥ 10)', `${formatScore(stats.rate_ge_10)} %`],
    ['Plus forte', formatScore(stats.highest)],
    ['Plus faible', formatScore(stats.lowest)],
    ['Non classés', stats.non_classes],
    ['≥ 10', `${stats.count_ge_10} / ${stats.effectif}`],
  ];
  cards.forEach(([label, value], index) => {
    const row = Math.floor(index / 4);
    const col = index % 4;
    drawStatCard(doc, label, value, MARGIN + col * (cardWidth + gap), y + row * (cardHeight + gap), cardWidth, cardHeight);
  });
  y += 2 * (cardHeight + gap) + 1;

  const brackets = stats.brackets.map((bracket) => `${bracket.label} : ${bracket.count}`).join('   ·   ');
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
  doc.text(`Répartition : ${brackets}`, MARGIN, y, { maxWidth: CONTENT_WIDTH });
  return y + 6;
}

function drawSignatures(doc, template, startY) {
  if (template.signatures.length === 0) return;
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = startY;
  if (y > pageHeight - 30) {
    doc.addPage();
    y = BODY_START_Y;
  } else {
    y += 4;
  }
  const columnWidth = CONTENT_WIDTH / template.signatures.length;
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
  template.signatures.forEach((label, index) => {
    const x = MARGIN + index * columnWidth;
    doc.text(label, x + 4, y);
    doc.setDrawColor(...rgb(EXPORT_THEME.base300));
    doc.setLineWidth(0.3);
    doc.line(x + 4, y + 15, x + columnWidth - 10, y + 15);
  });
}

function drawPageNumbers(doc) {
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    drawFooter(doc, page, pages);
  }
}

/** Construit la fiche PDF A4 paysage à partir d'une fiche déjà calculée par le domaine. */
export async function buildPeriodPdf({ sheet, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const model = normalizeTemplate(template);
  const title = ['FICHE DE NOTES', meta.class_name, meta.subject_name].filter(Boolean).join(' — ');
  const doc = newLandscapeDoc(`Fiche ${[meta.class_name, meta.subject_name].filter(Boolean).join(' - ')}`);
  await embedUnicodeFonts(doc, fetchFont);

  const columns = buildDocumentColumns(model, meta.assessments ?? []);
  const fontSize = columns.length > 12 ? 7.5 : 9;

  autoTable(doc, {
    startY: BODY_START_Y,
    margin: { top: BODY_START_Y, bottom: 20, left: MARGIN, right: MARGIN },
    head: [columns.map((column) => column.label)],
    body: sheet.rows.map((row) => columns.map((column) => cellText(row, column.key, column.assessment))),
    theme: 'grid',
    styles: {
      font: FONT_NAME,
      fontSize,
      textColor: rgb(EXPORT_THEME.baseContent),
      lineColor: rgb(EXPORT_THEME.base300),
      lineWidth: 0.2,
      cellPadding: 1.6,
    },
    headStyles: {
      fillColor: rgb(EXPORT_THEME.primary),
      textColor: rgb(EXPORT_THEME.base100),
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
      cellPadding: 2,
    },
    alternateRowStyles: { fillColor: rgb(EXPORT_THEME.base200) },
    columnStyles: tableColumnStyles(columns),
    didParseCell: boldKeyStyles(columns, ['rank', 'moyenne', 'total']),
    didDrawPage: () => drawPageHeader(doc, meta, model, title),
  });

  let y = doc.lastAutoTable.finalY + 5;
  if (sheet.diagnostics.length > 0) {
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...rgb(EXPORT_THEME.warning));
    doc.text(`${sheet.diagnostics.length} anomalie(s) de saisie signalée(s).`, MARGIN, y, { maxWidth: CONTENT_WIDTH });
    y += 5;
  }

  y = drawStatistics(doc, sheet, model, y);
  drawSignatures(doc, model, y);
  drawPageNumbers(doc);
  return doc;
}

export async function exportPeriodPdf({ sheet, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const doc = await buildPeriodPdf({ sheet, meta, template, fetchFont });
  saveBlob(doc.output('blob'), documentFilename({ ...meta, prefix: 'fiche-notes' }, 'pdf'));
}

export async function buildAnnualPdf({ annual, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const model = normalizeTemplate(template);
  const doc = newLandscapeDoc(`Récapitulatif annuel ${meta.class_name ?? ''}`.trim());
  await embedUnicodeFonts(doc, fetchFont);
  const periods = annual?.periods ?? [];
  const columns = [
    { key: 'rank', label: 'Rang' },
    { key: 'name', label: 'Élève' },
    ...periods.map((p) => ({ key: `p${p.order}`, label: `P${p.order}`, numeric: true })),
    { key: 'moyenne', label: 'Moyenne annuelle', numeric: true },
    { key: 'appreciation', label: 'Appréciation' },
    { key: 'mention', label: 'Mention' },
  ];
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
  const title = ['RÉCAPITULATIF ANNUEL', meta.class_name, meta.subject_name].filter(Boolean).join(' — ');
  const startY = BODY_START_Y;
  autoTable(doc, {
    startY,
    margin: { top: startY, bottom: 20, left: MARGIN, right: MARGIN },
    head: [columns.map((column) => column.label)],
    body,
    theme: 'grid',
    styles: {
      font: FONT_NAME,
      fontSize: columns.length > 11 ? 7.8 : 9,
      textColor: rgb(EXPORT_THEME.baseContent),
      lineColor: rgb(EXPORT_THEME.base300),
      lineWidth: 0.2,
      cellPadding: 1.6,
    },
    headStyles: {
      fillColor: rgb(EXPORT_THEME.primary),
      textColor: rgb(EXPORT_THEME.base100),
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
    },
    alternateRowStyles: { fillColor: rgb(EXPORT_THEME.base200) },
    columnStyles: tableColumnStyles(columns, { assessmentWidth: 18 }),
    didParseCell: boldKeyStyles(columns, ['rank', 'moyenne']),
    didDrawPage: () => drawPageHeader(doc, meta, model, title),
  });
  let y = (doc.lastAutoTable?.finalY ?? startY) + 8;
  if (model.show_statistics) {
    const stats = annual?.result?.statistics;
    doc.setFillColor(...rgb(EXPORT_THEME.primary));
    doc.rect(MARGIN, y, 2, 5, 'F');
    doc.setFont(FONT_NAME, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...rgb(EXPORT_THEME.primary));
    doc.text('STATISTIQUES ANNUELLES', MARGIN + 4, y + 4);
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
    doc.text(
      `Effectif : ${stats?.effectif ?? 0}   ·   Évalués : ${stats?.evalues ?? 0}   ·   Moyenne : ${formatScore(stats?.class_average)}   ·   ≥ 10 : ${stats?.count_ge_10 ?? 0}`,
      MARGIN,
      y + 10,
      { maxWidth: CONTENT_WIDTH },
    );
    y += 15;
  }
  drawSignatures(doc, model, y);
  drawPageNumbers(doc);
  return doc;
}

export async function exportAnnualPdf({ annual, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const doc = await buildAnnualPdf({ annual, meta, template, fetchFont });
  saveBlob(doc.output('blob'), documentFilename({ ...meta, prefix: 'recap-annuel' }, 'pdf'));
}

export async function buildStudentPdf({ annual, sheet, student, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const model = normalizeTemplate(template);
  const doc = newLandscapeDoc(`Relevé individuel ${student?.last_name ?? ''} ${student?.first_names ?? ''}`.trim());
  await embedUnicodeFonts(doc, fetchFont);
  const title = ['RELEVÉ INDIVIDUEL', `${student?.last_name ?? ''} ${student?.first_names ?? ''}`.trim()].filter(Boolean).join(' — ');
  let y = drawPageHeader(doc, meta, model, title);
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
    styles: { font: FONT_NAME, fontSize: 9, textColor: rgb(EXPORT_THEME.baseContent), lineColor: rgb(EXPORT_THEME.base300), lineWidth: 0.2, cellPadding: 1.8 },
    headStyles: { fillColor: rgb(EXPORT_THEME.primary), textColor: rgb(EXPORT_THEME.base100), fontStyle: 'bold', halign: 'center' },
    alternateRowStyles: { fillColor: rgb(EXPORT_THEME.base200) },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;
  if (sheet) {
    doc.setFont(FONT_NAME, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...rgb(EXPORT_THEME.primary));
    doc.text(`Détail période ${meta.period_order}`, MARGIN, y);
    y += 4;
    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN, right: MARGIN },
      head: [['Évaluation', 'Note', 'Barème']],
      body: (meta.assessments ?? []).map((a) => {
        const g = sheet.rows.find((r) => r.student_id === student?.id)?.grades?.[a.id];
        return [
          a.label || a.type,
          g?.raw == null ? (g?.status && g.status !== 'present' ? (GRADE_STATUS_LABELS[g.status] ?? '—') : '—') : formatScore(g.raw),
          String(a.max_score),
        ];
      }),
      theme: 'grid',
      styles: { font: FONT_NAME, fontSize: 8.5, textColor: rgb(EXPORT_THEME.baseContent), lineColor: rgb(EXPORT_THEME.base300), lineWidth: 0.2 },
      headStyles: { fillColor: rgb(EXPORT_THEME.primary), textColor: rgb(EXPORT_THEME.base100), fontStyle: 'bold', halign: 'center' },
      alternateRowStyles: { fillColor: rgb(EXPORT_THEME.base200) },
    });
  }
  drawSignatures(doc, model, (doc.lastAutoTable?.finalY ?? y) + 8);
  drawPageNumbers(doc);
  return doc;
}

export async function exportStudentPdf({ annual, sheet, student, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const doc = await buildStudentPdf({ annual, sheet, student, meta, template, fetchFont });
  saveBlob(doc.output('blob'), documentFilename({ ...meta, prefix: 'releve-individuel', student_name: `${student?.last_name ?? ''}-${student?.first_names ?? ''}` }, 'pdf'));
}

export async function buildStatisticsPdf({ sheet, annual, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const model = normalizeTemplate(template);
  const doc = newLandscapeDoc(`Rapport statistique ${meta.class_name ?? ''}`.trim());
  await embedUnicodeFonts(doc, fetchFont);
  const title = ['RAPPORT STATISTIQUE', meta.class_name, meta.subject_name].filter(Boolean).join(' — ');
  let y = drawPageHeader(doc, meta, model, title);
  y = drawStatistics(doc, sheet, model, y);
  if (annual?.result?.statistics) {
    const s = annual.result.statistics;
    doc.setFont(FONT_NAME, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...rgb(EXPORT_THEME.primary));
    doc.text('SYNTHÈSE ANNUELLE', MARGIN, y);
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...rgb(EXPORT_THEME.baseContent));
    doc.text(
      `Effectif : ${s.effectif}   ·   Évalués : ${s.evalues}   ·   Moyenne annuelle : ${formatScore(s.class_average)}`,
      MARGIN,
      y + 6,
      { maxWidth: CONTENT_WIDTH },
    );
    y += 12;
  }
  drawSignatures(doc, model, y);
  drawPageNumbers(doc);
  return doc;
}

export async function exportStatisticsPdf({ sheet, annual, meta = {}, template = DEFAULT_TEMPLATE, fetchFont }) {
  const doc = await buildStatisticsPdf({ sheet, annual, meta, template, fetchFont });
  saveBlob(doc.output('blob'), documentFilename({ ...meta, prefix: 'rapport-statistique' }, 'pdf'));
}
