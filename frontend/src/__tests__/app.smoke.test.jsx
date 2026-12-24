// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App.jsx';

describe('application locale M2', () => {
  it('affiche le tableau de bord et le menu sans compte ni réseau', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Tableau de bord' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Classes' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Saisie des notes' })).toBeTruthy();
    expect(screen.getByText(/Enregistré sur l'appareil/)).toBeTruthy();
    expect(screen.getByText('Créer ma première classe')).toBeTruthy();
  });
});
