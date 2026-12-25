// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from '../../App.jsx';
import { PAGE_METADATA } from '../../config/metadata.js';

describe('titres et descriptions meta', () => {
  afterEach(cleanup);

  it.each(Object.entries(PAGE_METADATA))('applique les métadonnées de %s', (path, { title, description }) => {
    window.history.pushState({}, '', path);
    render(<App />);
    expect(document.title).toBe(title);
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(description);
  });
});
