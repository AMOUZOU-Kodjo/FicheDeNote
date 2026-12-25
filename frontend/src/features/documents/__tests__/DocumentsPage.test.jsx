// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import { DocumentsPage } from '../DocumentsPage.jsx';

const select = vi.fn();
const exportPeriodPdf = vi.fn(async () => {});
const exportStudentPdf = vi.fn(async () => {});

vi.mock('../../../hooks/useLocalData.js', () => ({
  useLocalData: () => ({
    repos: {},
    schoolYears: [{ id: 'y1', label: '2026-2027' }],
    periods: [{ id: 'p1', year_id: 'y1', order: 1, weight: 1, status: 'open' }],
    classes: [{ id: 'c1', year_id: 'y1', name: '6e A' }],
    subjects: [{ id: 'su1', name: 'Mathématiques' }],
    courses: [{ id: 'co1', class_id: 'c1', subject_id: 'su1', coefficient: 4 }],
    students: [
      { id: 's1', class_id: 'c1', last_name: 'Doe', first_names: 'Jean' },
      { id: 's2', class_id: 'c1', last_name: 'Ado', first_names: 'Awa' },
    ],
    assessments: [{ id: 'a1', course_id: 'co1', period_id: 'p1', type: 'interrogation', max_score: 20 }],
    grades: [{ id: 'g1', assessment_id: 'a1', student_id: 's1', value: '14', status: 'present' }],
  }),
}));

vi.mock('../../../hooks/useLocalProfile.js', () => ({
  useLocalProfile: () => [{ establishment: 'École Primaire', lastSaisie: {} }, vi.fn()],
}));

vi.mock('../../../hooks/usePeriodSelection.js', () => ({
  usePeriodSelection: () => ({
    classGroup: { id: 'c1', name: '6e A' },
    year: { id: 'y1', label: '2026-2027' },
    yearPeriods: [{ id: 'p1', year_id: 'y1', order: 1, weight: 1, status: 'open' }],
    classCourses: [{ id: 'co1', class_id: 'c1', subject_id: 'su1', coefficient: 4 }],
    classId: 'c1',
    courseId: 'co1',
    periodId: 'p1',
    course: { id: 'co1', class_id: 'c1', subject_id: 'su1', coefficient: 4 },
    period: { id: 'p1', year_id: 'y1', order: 1, weight: 1, status: 'open' },
    subject: { id: 'su1', name: 'Mathématiques' },
    select,
  }),
}));

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: () => ({ row: null, template: {
    header: { school: '', motto: '', mentions: '' },
    visible_columns: ['rank', 'name', 'moyenne'],
    columns: { rank: 'Rang', name: 'Élève', moyenne: 'Moyenne' },
    show_assessments: true,
    show_statistics: true,
    signatures: ['', ''],
  } }),
}));

vi.mock('../../../exports/pdf.js', () => ({
  exportPeriodPdf: () => exportPeriodPdf(),
  exportAnnualPdf: vi.fn(async () => {}),
  exportStudentPdf: () => exportStudentPdf(),
  exportStatisticsPdf: vi.fn(async () => {}),
}));

vi.mock('../../../exports/excel.js', () => ({
  exportPeriodExcel: vi.fn(async () => {}),
  exportAnnualExcel: vi.fn(async () => {}),
  exportStudentExcel: vi.fn(async () => {}),
  exportStatisticsExcel: vi.fn(async () => {}),
}));

function renderPage() {
  return render(<ToastProvider><MemoryRouter><DocumentsPage /></MemoryRouter></ToastProvider>);
}

describe('DocumentsPage', () => {
  it('propose les quatre types de documents et préremplit tous les champs du modèle', () => {
    const { container } = renderPage();
    expect(screen.getByRole('heading', { name: 'Documents' })).toBeTruthy();
    for (const label of ['Fiche de notes', 'Récapitulatif annuel', 'Relevé individuel', 'Rapport statistique']) {
      expect(screen.getByRole('button', { name: new RegExp(`^${label}`) })).toBeTruthy();
    }
    expect(screen.getByLabelText('Établissement (en-tête)').value).toBe('École Primaire');
    expect(screen.getByLabelText('École / établissement').value).toBe('École Primaire');
    expect(screen.getByLabelText('Devise').value).toBe('Travail · Discipline · Réussite');
    expect(screen.getByRole('textbox', { name: 'Mentions' }).value).toBe('Mentions : TB · B · AB · P');
    expect(screen.getByLabelText('Signature 1').value).toBe('Le professeur');
    expect(screen.getByLabelText('Signature 2').value).toBe('Le chef d’établissement');
    expect(container.querySelectorAll('a')).toHaveLength(0);
    const primaries = [...container.querySelectorAll('.btn-primary')];
    expect(primaries).toHaveLength(1);
    expect(primaries[0].textContent).toContain('Télécharger le PDF — Fiche de notes');
  });

  it('exporte la fiche de période en PDF et demande un élève pour le relevé individuel', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Télécharger le PDF/ }));
    await vi.waitFor(() => expect(exportPeriodPdf).toHaveBeenCalledOnce());

    fireEvent.click(screen.getByRole('button', { name: /Relevé individuel/ }));
    expect(screen.getByRole('combobox', { name: 'Élève' })).toBeTruthy();
  });
});
