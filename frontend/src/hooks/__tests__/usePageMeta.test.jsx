// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from '../../App.jsx';
import { PAGE_METADATA, SOCIAL_IMAGE_URL } from '../../config/metadata.js';

describe('titres, descriptions et balises sociales par page', () => {
  afterEach(cleanup);

  it.each(Object.entries(PAGE_METADATA))('applique les métadonnées de %s', (path, { title, description }) => {
    window.history.pushState({}, '', path);
    render(<App />);
    const meta = (attribute, key) => document.querySelector(`meta[${attribute}="${key}"]`)?.getAttribute('content');
    expect(document.title).toBe(title);
    expect(meta('name', 'description')).toBe(description);
    expect(meta('property', 'og:title')).toBe(title);
    expect(meta('property', 'og:description')).toBe(description);
    expect(meta('property', 'og:url')).toBe(`https://mesnotes.pages.dev${path}`);
    expect(meta('property', 'og:image')).toBe(SOCIAL_IMAGE_URL);
    expect(meta('property', 'og:image:width')).toBe('1200');
    expect(meta('property', 'og:image:height')).toBe('630');
    expect(meta('name', 'twitter:card')).toBe('summary_large_image');
    expect(meta('name', 'twitter:title')).toBe(title);
    expect(meta('name', 'twitter:description')).toBe(description);
    expect(meta('name', 'twitter:image')).toBe(SOCIAL_IMAGE_URL);
  });
});
