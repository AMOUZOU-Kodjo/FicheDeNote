// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App.jsx';

describe('application locale M2', () => {
  it('affiche la page d’accueil publique avec son accès au carnet', () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(screen.getByRole('heading', {
      name: 'Le carnet de notes qui fonctionne même sans Internet',
    })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Ouvrir mon carnet de notes/ }).length).toBeGreaterThan(0);
  });

  it('affiche le tableau de bord et le menu sans compte ni réseau', () => {
    window.history.pushState({}, '', '/tableau-de-bord');
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Tableau de bord' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Classes' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Saisie des notes' })).toBeTruthy();
    expect(screen.getByText(/Enregistré sur l'appareil/)).toBeTruthy();
    expect(screen.getByText('Créer ma première classe')).toBeTruthy();
  });
});
