// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../App.jsx';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sidebar mobile', () => {
  it('ouvre le menu sur le côté gauche avec un voile à droite', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));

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

    fireEvent.click(screen.getByRole('button', { name: 'Fermer le menu' }));
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
  });
});
