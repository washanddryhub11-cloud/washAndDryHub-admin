export const API_BASE = 'http://localhost:5000/api';

export interface AuthUser {
  token: string;
  username: string;
  role: 'admin' | 'guest';
}

const STORAGE_KEY = 'washanddryhub.auth';

export const getAuthUser = (): AuthUser | null => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

export const setAuthUser = (user: AuthUser | null) => {
  if (user) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  else sessionStorage.removeItem(STORAGE_KEY);
};

// Attach the session token to every API request and return to the login
// screen if the server rejects the session.
const originalFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (!url.startsWith(API_BASE)) return originalFetch(input, init);

  const user = getAuthUser();
  const headers = new Headers(init?.headers);
  if (user) headers.set('Authorization', `Bearer ${user.token}`);
  const res = await originalFetch(input, { ...init, headers });
  if (res.status === 401 && user && !url.endsWith('/login')) {
    setAuthUser(null);
    window.location.reload();
  }
  return res;
};
