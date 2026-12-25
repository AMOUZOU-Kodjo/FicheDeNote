import { useEffect } from 'react';
import { getPageMetadata } from '../config/metadata.js';

export function usePageMeta(pathname) {
  useEffect(() => {
    const { title, description } = getPageMetadata(pathname);
    document.title = title;
    let tag = document.querySelector('meta[name="description"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'description');
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', description);
  }, [pathname]);
}
