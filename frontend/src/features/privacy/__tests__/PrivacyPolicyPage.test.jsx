// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../../../App.jsx';
import { PRIVACY_CONTACT_EMAIL } from '../../../config/privacy.js';

describe('politique de confidentialité', () => {
  it('est accessible depuis le pied de page de l’application', () => {
    window.history.pushState({}, '', '/tableau-de-bord');
    render(<App />);
    const footerLink = screen.getByRole('link', { name: 'Politique de confidentialité' });
    expect(footerLink.getAttribute('href')).toBe('/politique-de-confidentialite');
  });

  it('présente en langage clair les données enregistrées, les durées et le contact pour les supprimer', () => {
    window.history.pushState({}, '', '/politique-de-confidentialite');
    const { container } = render(<App />);

    expect(screen.getByRole('heading', { name: 'Politique de confidentialité' })).toBeTruthy();
    expect(screen.getByText(/1\. Informations enregistrées par le service/)).toBeTruthy();
    expect(screen.getByText(/2\. Cookies et données gardées sur votre appareil/)).toBeTruthy();
    expect(screen.getByText(/3\. Outils de mesure, destinataires et journaux/)).toBeTruthy();
    expect(screen.getByText(/4\. Combien de temps les données sont conservées/)).toBeTruthy();
    expect(screen.getByText(/5\. Supprimer vos données et nous contacter/)).toBeTruthy();

    // Contenu fidèle au code, mais compréhensible par un enseignant non développeur.
    expect(screen.getByText(/Adresse e-mail, nom facultatif et mot de passe protégé/)).toBeTruthy();
    expect(screen.getByText(/le matricule et la date de naissance sont facultatifs/)).toBeTruthy();
    expect(screen.getByText(/absence justifiée, absence non justifiée ou dispense/)).toBeTruthy();
    expect(screen.getByText('Cookie de connexion')).toBeTruthy();
    expect(screen.getByText('Carnet de notes de cet appareil')).toBeTruthy();
    expect(screen.getByText(/Outils de mesure : aucun/)).toBeTruthy();
    expect(screen.getByText(/Aucun cookie de suivi n’est déposé/)).toBeTruthy();
    expect(container.textContent).toContain('Aucune publicité, aucun outil de mesure d’audience et aucun traceur de suivi');

    // Aucun jargon technique ou identifiant interne dans la page publique.
    for (const terme of [
      'refresh_token', 'localStorage', 'IndexedDB', 'Dexie', 'HttpOnly',
      'SameSite', 'scrypt', 'JSON', 'PWA', 'service worker', '/api/v1/auth',
    ]) {
      expect(container.textContent, `terme technique restant : ${terme}`).not.toContain(terme);
    }

    const contactAction = screen.getByRole('link', { name: /Demander la suppression par e-mail/ });
    expect(contactAction.getAttribute('href')).toContain(`mailto:${PRIVACY_CONTACT_EMAIL}`);
    expect(contactAction.textContent).toContain(PRIVACY_CONTACT_EMAIL);
    expect(screen.getAllByRole('link', { name: 'Paramètres' })
      .some((link) => link.getAttribute('href') === '/settings')).toBe(true);
  });
});
