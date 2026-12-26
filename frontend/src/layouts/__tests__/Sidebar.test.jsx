// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../App.jsx';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

function stubMedia(matches) {
  vi.stubGlobal('matchMedia', () => ({
    matches,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

describe('sidebar mobile', () => {
  it('ouvre le menu sur le côté gauche avec un voile à droite et un retour à l’accueil', () => {
    stubMedia(false);

    window.history.pushState({}, '', '/tableau-de-bord');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir le menu' }));

    const dialog = screen.getByRole('dialog', { name: 'Menu' });
    const aside = dialog.querySelector('aside');
    expect(aside).not.toBeNull();
    expect(dialog.firstElementChild).toBe(aside);
    expect(aside.className).toContain('border-r');
    expect(aside.className).not.toContain('border-l');
    expect(dialog.lastElementChild.className).toContain('bg-base-content/40');

    const home = screen.getByRole('link', { name: 'Retour à l’accueil' });
    expect(home.getAttribute('href')).toBe('/');

    fireEvent.click(screen.getByRole('button', { name: 'Fermer le menu' }));
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
  });
});

describe('sidebar desktop réduite', () => {
  it('empile le logo et le bouton de déploiement sans débordement et garde l’accès à l’accueil', () => {
    stubMedia(true);
    localStorage.setItem('carnet-notes:sidebar-open', 'false');

    window.history.pushState({}, '', '/tableau-de-bord');
    render(<App />);

    const aside = document.querySelector('aside');
    expect(aside.className).toContain('w-20');

    const header = aside.firstElementChild;
    expect(header.className).toContain('flex-col');
    const logo = header.querySelector('img');
    expect(logo.className).toContain('size-9');
    const toggle = screen.getByRole('button', { name: 'Déployer le menu' });
    expect(toggle.className).toContain('w-11');

    const home = screen.getByRole('link', { name: 'Retour à l’accueil' });
    expect(home.getAttribute('href')).toBe('/');
    expect(home.className).toContain('btn-ghost');
    expect(home.className).not.toContain('btn-primary');
    expect(home.textContent).not.toContain('Retour à l’accueil'); // icône seule quand réduite

    fireEvent.click(toggle);
    expect(aside.className).toContain('w-64');
    expect(screen.getByRole('link', { name: 'Retour à l’accueil' }).textContent).toContain('Retour à l’accueil');
  });
});
