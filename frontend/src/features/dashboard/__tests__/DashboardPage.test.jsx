// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DashboardPage } from '../DashboardPage.jsx';

vi.mock('../../../hooks/useLocalData.js', () => ({
  useLocalData: () => ({
    classes: [{ id: 'c1', name: '6e A' }],
    students: [{ id: 's1' }, { id: 's2' }],
    courses: [{ id: 'co1', class_id: 'c1', subject_id: 'su1', coefficient: 4 }],
    subjects: [{ id: 'su1', name: 'Mathématiques' }],
    assessments: [{ id: 'a1' }],
    periods: [{ id: 'p1', order: 1 }],
  }),
}));

vi.mock('../../../hooks/useLocalProfile.js', () => ({
  useLocalProfile: () => [{ name: 'Mme Diallo', establishment: 'École Primaire', lastSaisie: { courseId: 'co1', periodId: 'p1' } }, vi.fn()],
}));

describe('DashboardPage', () => {
  it('présente des boutons d’action et aucun lien texte dans les cartes', () => {
    const { container } = render(<MemoryRouter><DashboardPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Bonjour Mme Diallo' })).toBeTruthy();
    expect(screen.getByText('6e A · Mathématiques · Période 1')).toBeTruthy();
    expect(container.querySelectorAll('a')).toHaveLength(0);
    for (const name of [
      'Reprendre la saisie',
      'Saisir des notes',
      'Consulter les résultats',
      'Générer des documents',
      'Classes et matières',
      'Gérer les élèves',
      'Paramètres',
    ]) {
      expect(screen.getAllByRole('button', { name: new RegExp(name) }).length).toBeGreaterThan(0);
    }
    const primaries = [...container.querySelectorAll('.btn-primary')];
    expect(primaries).toHaveLength(1);
    expect(primaries[0].textContent).toContain('Ouvrir la grille de saisie des notes');
  });
});
