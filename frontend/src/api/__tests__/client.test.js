import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../client.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('api client', () => {
  it('réessaie plusieurs fois si la connexion est coupée au réveil du serveur', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce({
        ok: true,
        text: async () => JSON.stringify({ ok: true }),
      });
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(globalThis, 'setTimeout').mockImplementation((fn) => { fn(); return 0; });

    await expect(api.register({ email: 'a@b.com', password: 'password123' })).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('abandonne après les tentatives et conserve une erreur réseau', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(globalThis, 'setTimeout').mockImplementation((fn) => { fn(); return 0; });

    await expect(api.register({ email: 'a@b.com', password: 'password123' })).rejects.toThrow(TypeError);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('ne réessaie pas une erreur HTTP (ex. 409)', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      text: async () => JSON.stringify({ error: 'email_already_used' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.register({ email: 'a@b.com', password: 'password123' }))
      .rejects.toMatchObject({ status: 409, message: 'email_already_used' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
