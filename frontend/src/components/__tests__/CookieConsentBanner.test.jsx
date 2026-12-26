// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../../App.jsx';
import { readConsent } from '../../privacy/consent.js';

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, '', '/tableau-de-bord');
});

describe('bandeau de consentement aux cookies', () => {
  it('affiche Accepter et Refuser avec la même visibilité dès la première visite', () => {
    render(<App />);
    const banner = screen.getByTestId('cookie-consent-banner');
    const accept = screen.getByRole('button', { name: 'Accepter' });
    const refuse = screen.getByRole('button', { name: 'Refuser' });

    expect(banner).toBeTruthy();
    expect(accept.className).toBe(refuse.className);
    expect(accept.className).toContain('btn-primary');
    expect(refuse.className).toContain('btn-primary');
    expect(screen.getByText(/aucun traceur publicitaire ni de mesure d’audience/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'En savoir plus' }).getAttribute('href'))
      .toBe('/politique-de-confidentialite');
    expect(readConsent()).toBeNull();
  });

  it('permet de refuser sans bloquer l’application, puis de changer d’avis depuis le pied de page', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Refuser' }));

    expect(screen.queryByTestId('cookie-consent-banner')).toBeNull();
    expect(readConsent()?.choice).toBe('refused');
    expect(screen.getByRole('heading', { name: 'Tableau de bord' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Gérer les cookies' }));
    expect(screen.getByText('Votre choix sur les cookies')).toBeTruthy();
    expect(screen.getByText(/Choix actuel : Refuser/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Accepter' }));
    expect(readConsent()?.choice).toBe('accepted');

    fireEvent.click(screen.getByRole('button', { name: 'Gérer les cookies' }));
    expect(screen.getByText(/Choix actuel : Accepter/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByTestId('cookie-consent-banner')).toBeNull();
  });
});
