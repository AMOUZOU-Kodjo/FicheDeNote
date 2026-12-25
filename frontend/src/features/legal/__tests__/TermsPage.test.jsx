// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../../../App.jsx';
import { PRIVACY_CONTACT_EMAIL } from '../../../config/privacy.js';

describe('conditions générales d’utilisation', () => {
  it('sont accessibles depuis le pied de page', () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    const link = screen.getByRole('link', { name: 'Conditions générales' });
    expect(link.getAttribute('href')).toBe('/conditions-generales');
    expect(screen.getByRole('link', { name: 'Politique de confidentialité' }).getAttribute('href'))
      .toBe('/politique-de-confidentialite');
  });

  it('décrit le service et signale explicitement les passages à compléter', () => {
    window.history.pushState({}, '', '/conditions-generales');
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Conditions générales d’utilisation' })).toBeTruthy();
    expect(screen.getByText(/Avant publication publique/)).toBeTruthy();
    expect(screen.getByText(/2\. Objet du Service/)).toBeTruthy();
    expect(screen.getByText(/5\. Engagements de l’Utilisateur/)).toBeTruthy();
    expect(screen.getByText(/loi togolaise n° 2019-014/)).toBeTruthy();
    expect(screen.getByText(/Aucune note n’est écrasée automatiquement/)).toBeTruthy();

    // Les champs que l'éditeur doit renseigner sont visibles dans la page.
    const pending = screen.getAllByText(/\[À compléter :/);
    expect(pending.length).toBeGreaterThan(10);
    expect(screen.getByText(/nom complet ou raison sociale, forme juridique/)).toBeTruthy();
    expect(screen.getByText(/droit applicable \(ex\. droit togolais\)/)).toBeTruthy();

    // Liens vers la politique de confidentialité et l'adresse de contact.
    expect(screen.getByRole('link', { name: 'politique de confidentialité' }).getAttribute('href'))
      .toBe('/politique-de-confidentialite');
    expect(screen.getAllByRole('link', { name: PRIVACY_CONTACT_EMAIL })
      .every((link) => link.getAttribute('href') === `mailto:${PRIVACY_CONTACT_EMAIL}`)).toBe(true);
  });
});
