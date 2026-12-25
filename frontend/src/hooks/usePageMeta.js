import { useEffect } from 'react';
import { getPageMetadata, SOCIAL_IMAGE_URL } from '../config/metadata.js';

function setMeta(attribute, key, content) {
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function usePageMeta(pathname) {
  useEffect(() => {
    const { title, description } = getPageMetadata(pathname);
    const url = `${SOCIAL_IMAGE_URL.replace(/\/og-image\.png$/, '')}${pathname}`;
    const imageAlt = `Carnet de notes — ${title}`;

    document.title = title;
    setMeta('name', 'description', description);

    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', 'Carnet de notes');
    setMeta('property', 'og:locale', 'fr_TG');
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:image', SOCIAL_IMAGE_URL);
    setMeta('property', 'og:image:secure_url', SOCIAL_IMAGE_URL);
    setMeta('property', 'og:image:type', 'image/png');
    setMeta('property', 'og:image:width', '1200');
    setMeta('property', 'og:image:height', '630');
    setMeta('property', 'og:image:alt', imageAlt);

    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', SOCIAL_IMAGE_URL);
    setMeta('name', 'twitter:image:alt', imageAlt);
  }, [pathname]);
}
