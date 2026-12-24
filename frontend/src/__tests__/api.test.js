import { api, tokenStore } from '../api';

const respond = (status, body) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });

describe('api client', () => {
  beforeEach(() => {
    localStorage.clear();
    global.fetch = jest.fn();
  });

  it('sends the saved token as a bearer header', async () => {
    tokenStore.set('abc');
    fetch.mockReturnValue(respond(200, { notes: [] }));
    await api.listNotes({ search: 'milk', sort: 'title' });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('/api/notes?sort=title&search=milk');
    expect(options.headers.Authorization).toBe('Bearer abc');
  });

  it('posts JSON bodies', async () => {
    fetch.mockReturnValue(respond(201, { note: {} }));
    await api.createNote({ title: 'A' });
    const [, options] = fetch.mock.calls[0];
    expect(options.method).toBe('POST');
    expect(options.body).toBe(JSON.stringify({ title: 'A' }));
  });

  it('throws the server message on failure', async () => {
    fetch.mockReturnValue(respond(400, { error: { message: 'Give your note a title.' } }));
    await expect(api.createNote({})).rejects.toThrow('Give your note a title.');
  });

  it('clears the token and announces expiry on 401', async () => {
    tokenStore.set('old');
    const expired = jest.fn();
    window.addEventListener('auth:expired', expired);
    fetch.mockReturnValue(respond(401, { error: { message: 'Your session has expired. Log in again.' } }));
    await expect(api.me()).rejects.toThrow();
    expect(tokenStore.get()).toBeNull();
    expect(expired).toHaveBeenCalled();
    window.removeEventListener('auth:expired', expired);
  });

  it('handles 204 responses', async () => {
    fetch.mockReturnValue(Promise.resolve({ ok: true, status: 204 }));
    await expect(api.deleteNote(1)).resolves.toBeNull();
  });

  it('explains when the backend is not running', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(api.login({})).rejects.toThrow('Cannot reach the server');
    fetch.mockReturnValue(Promise.resolve({ ok: false, status: 500, json: () => Promise.reject(new Error('no body')) }));
    await expect(api.login({})).rejects.toThrow('Cannot reach the server');
  });
});
