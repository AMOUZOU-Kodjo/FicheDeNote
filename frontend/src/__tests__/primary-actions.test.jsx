// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from '../App.jsx';

const EXPECTED = {
  '/': 'Ouvrir mon carnet de notes',
  '/tableau-de-bord': 'Créer ma première classe',
  '/classes': 'Créer une année scolaire',
  '/eleves': 'Créer ma première classe',
  '/grades': 'Créer une évaluation',
  '/results': 'Aller à la saisie',
  '/documents': 'Configurer une classe et un cours',
  '/settings': 'Se connecter',
  '/politique-de-confidentialite': 'Demander la suppression par e-mail',
  '/conditions-generales': 'Contacter l’éditeur par e-mail',
};

describe('une seule action principale par page', () => {
  afterEach(cleanup);

  it.each(Object.entries(EXPECTED))('%s n’affiche qu’un bouton principal : %s', (path, label) => {
    window.history.pushState({}, '', path);
    render(<App />);
    const main = document.querySelector('main');
    const primaries = [...main.querySelectorAll('.btn-primary')];
    expect(primaries, `boutons principaux sur ${path} : ${primaries.map((b) => b.textContent).join(' | ')}`).toHaveLength(1);
    expect(primaries[0].textContent).toContain(label);
  });
});
