// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import { ClassesPage } from '../ClassesPage.jsx';

const updateProfile = vi.fn();

vi.mock('../../../hooks/useLocalData.js', () => ({
  useLocalData: () => ({
    repos: { school_year: {}, period: {}, class_group: {}, course: {}, subject: {} },
    schoolYears: [
      { id: 'y1', label: '2026-2027', period_type: 'trimestre' },
      { id: 'y0', label: '2025-2026', period_type: 'trimestre' },
    ],
    periods: [
      { id: 'p1', year_id: 'y1', order: 1, weight: 1, status: 'open' },
      { id: 'p0', year_id: 'y0', order: 1, weight: 1, status: 'closed' },
    ],
    classes: [
      { id: 'c1', year_id: 'y1', name: '6e A' },
      { id: 'c0', year_id: 'y0', name: '5e B' },
    ],
    students: [{ id: 's1', class_id: 'c1' }],
    subjects: [{ id: 'su1', name: 'Mathématiques' }],
    courses: [{ id: 'co1', class_id: 'c1', subject_id: 'su1', coefficient: 4 }],
  }),
}));

vi.mock('../../../hooks/useLocalProfile.js', () => ({
  useLocalProfile: () => [{ lastSelection: {}, lastSaisie: {} }, updateProfile],
}));

function renderPage() {
  return render(<ToastProvider><MemoryRouter><ClassesPage /></MemoryRouter></ToastProvider>);
}

describe('ClassesPage', () => {
  it('affiche l’année active, les périodes, classes et cours sans lien texte', () => {
    const { container } = renderPage();
    expect(screen.getByRole('heading', { name: 'Classes et matières' })).toBeTruthy();
    expect(screen.getAllByText('6e A').length).toBeGreaterThan(0);
    expect(screen.queryByText('5e B')).toBeNull();
    expect(screen.getByText('Période 1')).toBeTruthy();
    expect(screen.getByText('coef. 4')).toBeTruthy();
    expect(container.querySelectorAll('a')).toHaveLength(0);
    const primaries = [...container.querySelectorAll('.btn-primary')];
    expect(primaries).toHaveLength(1);
    expect(primaries[0].textContent).toContain('Ouvrir la grille de saisie des notes');
  });

  it('change d’année scolaire active au clic', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /2025-2026/ }));
    expect(screen.getAllByText('5e B').length).toBeGreaterThan(0);
    expect(screen.queryByText('6e A')).toBeNull();
    expect(screen.getByText('Clôturée')).toBeTruthy();
    expect(screen.getByText('Étapes de configuration')).toBeTruthy();
  });
});
