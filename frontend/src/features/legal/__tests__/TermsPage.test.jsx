// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../../../App.jsx';
import {
  PRIVACY_CONTACT_EMAIL,
  SITE_PUBLIC_URL,
  SITE_PUBLISHER_NAME,
} from '../../../config/legal.js';

describe('conditions générales d’utilisation', () => {
  it('sont accessibles depuis le pied de page', () => {
    window.history.pushState({}, '', '/tableau-de-bord');
    render(<App />);
    const link = screen.getByRole('link', { name: 'Conditions générales' });
    expect(link.getAttribute('href')).toBe('/conditions-generales');
    expect(screen.getByRole('link', { name: 'Politique de confidentialité' }).getAttribute('href'))
      .toBe('/politique-de-confidentialite');
    expect(screen.getByText(new RegExp(SITE_PUBLISHER_NAME))).toBeTruthy();
  });

  it('publie une version provisoire complète, sans marqueur à compléter', () => {
    window.history.pushState({}, '', '/conditions-generales');
    const { container } = render(<App />);

    expect(screen.getByRole('heading', { name: 'Conditions générales d’utilisation' })).toBeTruthy();
    expect(screen.getByText(/Version 1\.0 — en vigueur depuis le 25 décembre 2026/)).toBeTruthy();
    expect(screen.getByText(/2\. Objet du Service/)).toBeTruthy();
    expect(screen.getByText(/5\. Engagements de l’Utilisateur/)).toBeTruthy();
    expect(screen.getByText(/loi togolaise n° 2019-014/)).toBeTruthy();
    expect(screen.getByText(/Aucune note n’est écrasée automatiquement/)).toBeTruthy();

    // Identité de l'éditeur et url publique renseignées.
    expect(screen.getByText('Éditeur du Service :')).toBeTruthy();
    expect(screen.getByText(new RegExp(`M\\. ${SITE_PUBLISHER_NAME}`))).toBeTruthy();
    expect(screen.getByText(/Enseignant et FabManager, physicien de formation/)).toBeTruthy();
    expect(screen.getByRole('link', { name: SITE_PUBLIC_URL }).getAttribute('href')).toBe(SITE_PUBLIC_URL);
    expect(screen.getByText(/droit togolais/)).toBeTruthy();
    expect(screen.getAllByText(/tribunaux compétents de Lomé/).length).toBeGreaterThan(0);

    // Aucun marqueur [À compléter] ne subsiste sur la page.
    expect(container.textContent).not.toContain('[À compléter');
    expect(container.textContent).not.toContain('À compléter');

    // Liens vers la politique de confidentialité et l'adresse de contact.
    expect(screen.getByRole('link', { name: 'politique de confidentialité' }).getAttribute('href'))
      .toBe('/politique-de-confidentialite');
    expect(screen.getAllByRole('link', { name: PRIVACY_CONTACT_EMAIL })
      .every((link) => link.getAttribute('href') === `mailto:${PRIVACY_CONTACT_EMAIL}`)).toBe(true);
  });
});
