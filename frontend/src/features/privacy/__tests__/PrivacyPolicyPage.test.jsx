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

  it('liste les données collectées, les durées et le contact pour les supprimer', () => {
    window.history.pushState({}, '', '/politique-de-confidentialite');
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Politique de confidentialité' })).toBeTruthy();
    expect(screen.getByText(/1\. Données que le site collecte vraiment/)).toBeTruthy();
    expect(screen.getByText(/2\. Cookies et stockage sur votre appareil/)).toBeTruthy();
    expect(screen.getByText(/3\. Outils de mesure et destinataires/)).toBeTruthy();
    expect(screen.getByText(/4\. Combien de temps les données sont conservées/)).toBeTruthy();
    expect(screen.getByText(/5\. Supprimer vos données et me contacter/)).toBeTruthy();

    // Formulaires et données réellement collectées.
    expect(screen.getByText(/Adresse e-mail, nom \(facultatif\), mot de passe/)).toBeTruthy();
    expect(screen.getByText(/matricule et date de naissance sont facultatifs/)).toBeTruthy();
    expect(screen.getByText(/absence justifiée, absence non justifiée ou dispense/)).toBeTruthy();
    expect(screen.getByText('refresh_token')).toBeTruthy();
    expect(screen.getByText('carnet-notes:local-profile')).toBeTruthy();
    expect(screen.getByText('carnet-notes-<identifiant>')).toBeTruthy();

    // Aucun outil de mesure, contact de suppression et lien de retour Paramètres.
    expect(screen.getByText(/Outils de mesure : aucun/)).toBeTruthy();
    expect(screen.getByText(/Aucun cookie de suivi n’est déposé/)).toBeTruthy();
    const contactAction = screen.getByRole('link', { name: /Demander la suppression par e-mail/ });
    expect(contactAction.getAttribute('href')).toContain(`mailto:${PRIVACY_CONTACT_EMAIL}`);
    expect(contactAction.textContent).toContain(PRIVACY_CONTACT_EMAIL);
    expect(screen.getAllByRole('link', { name: 'Paramètres' })
      .some((link) => link.getAttribute('href') === '/settings')).toBe(true);
  });
});
