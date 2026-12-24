const TOKEN_KEY = 'notes_token';
const OFFLINE = 'Cannot reach the server. Start the backend (npm run dev in the backend folder) and try again.';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch (err) {
    throw new Error(OFFLINE);
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && token) {
      tokenStore.clear();
      window.dispatchEvent(new Event('auth:expired'));
    }
    // The dev proxy answers 5xx with no JSON body when the backend is not running.
    const unreachable = !data && res.status >= 500;
    const error = new Error((data && data.error && data.error.message) || (unreachable ? OFFLINE : 'Something went wrong. Try again.'));
    error.status = res.status;
    throw error;
  }
  return data;
}

export const api = {
  signup: (body) => request('/auth/signup', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/users/me'),
  listNotes: ({ search = '', sort = 'newest' } = {}) => {
    const params = new URLSearchParams({ sort });
    if (search) params.set('search', search);
    return request(`/notes?${params}`);
  },
  getNote: (id) => request(`/notes/${id}`),
  createNote: (body) => request('/notes', { method: 'POST', body }),
  updateNote: (id, body) => request(`/notes/${id}`, { method: 'PUT', body }),
  deleteNote: (id) => request(`/notes/${id}`, { method: 'DELETE' }),
  exportNotes: () => request('/notes/export'),
  importNotes: (notes) => request('/notes/import', { method: 'POST', body: { notes } }),
};
