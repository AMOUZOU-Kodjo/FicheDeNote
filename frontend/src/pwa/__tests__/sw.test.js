import { describe, expect, it, vi } from 'vitest';

const listeners = new Map();
const skipWaiting = vi.fn();
const claim = vi.fn();
const registerRoute = vi.fn();
const NetworkFirst = vi.fn();

vi.mock('workbox-precaching', () => ({
  cleanupOutdatedCaches: vi.fn(),
  precacheAndRoute: vi.fn(),
  matchPrecache: vi.fn(),
}));
vi.mock('workbox-routing', () => ({
  NavigationRoute: vi.fn(),
  registerRoute: (...args) => registerRoute(...args),
}));
vi.mock('workbox-strategies', () => ({
  NetworkFirst: class {
    constructor(...args) {
      NetworkFirst(...args);
    }
  },
}));

describe('service worker', () => {
  it('applique la mise à jour quand la bannière envoie SKIP_WAITING', async () => {
    globalThis.self = {
      __WB_MANIFEST: [],
      addEventListener: (type, fn) => listeners.set(type, fn),
      skipWaiting,
      clients: { claim },
    };
    await import('../../sw.js');

    listeners.get('message')({ data: { type: 'SKIP_WAITING' } });
    expect(skipWaiting).toHaveBeenCalledOnce();

    const waitUntil = vi.fn();
    listeners.get('activate')({ waitUntil });
    expect(waitUntil).toHaveBeenCalledOnce();
    await waitUntil.mock.calls[0][0];
    expect(claim).toHaveBeenCalledOnce();

    expect(NetworkFirst).toHaveBeenCalledWith(expect.objectContaining({ cacheName: 'carnet-notes-navigation' }));
    expect(registerRoute).toHaveBeenCalledOnce();
    delete globalThis.self;
  });
});
