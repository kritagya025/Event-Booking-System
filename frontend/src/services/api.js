// API Service module with HttpOnly Cookie credentials, safe session parsing,
// fast abort timeout, and single-flight refresh token deduplication

const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
const isLocalhostHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (isLocalhostHost ? 'http://localhost:8080/api' : '/api');

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export const getStoredToken = () => null; // Tokens are securely stored in HttpOnly cookies

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem('user');
    return null;
  }
};

export const setAuthSession = (_accessToken, _refreshToken, user) => {
  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
  }
};

export const clearAuthSession = () => {
  localStorage.removeItem('user');
};

export const getCsrfToken = () => {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )XSRF-TOKEN=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
};

let refreshPromise = null;

function ensureLocalBackendReachable() {
  if (isHttps && !isLocalhostHost && !import.meta.env.VITE_API_BASE_URL && BASE_URL.includes('localhost')) {
    throw new Error('Local backend not accessible from remote production domain');
  }
}

function buildRequestHeaders(customHeaders = {}) {
  const csrfToken = getCsrfToken();
  return {
    'Content-Type': 'application/json',
    ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {}),
    ...customHeaders,
  };
}

export async function apiFetch(endpoint, options = {}) {
  ensureLocalBackendReachable();

  const timeoutMs = options.timeout || 1500;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const headers = buildRequestHeaders(options.headers);

  try {
    let response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      signal: options.signal || controller.signal,
      credentials: 'include',
      headers,
    });
    clearTimeout(timeoutId);

    // Deduplicate concurrent token refresh swaps across parallel 401 responses
    if (response.status === 401 && endpoint !== '/auth/login' && endpoint !== '/auth/refresh') {
      const refreshed = await refreshTokenSingleFlight();
      if (refreshed) {
        response = await fetch(`${BASE_URL}${endpoint}`, {
          ...options,
          credentials: 'include',
          headers: buildRequestHeaders(options.headers),
        });
      } else {
        clearAuthSession();
        window.dispatchEvent(new Event('auth-expired'));
      }
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'An unexpected error occurred.' }));
      let msg = errorData.message || `HTTP Error ${response.status}`;
      if (errorData.details && typeof errorData.details === 'object') {
        const detailsList = Object.entries(errorData.details)
          .map(([field, err]) => `${field}: ${err}`)
          .join(', ');
        if (detailsList) {
          msg += ` (${detailsList})`;
        }
      }
      throw new ApiError(msg, response.status, errorData.details || null);
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

async function refreshTokenSingleFlight() {
  if (!refreshPromise) {
    refreshPromise = tryRefreshToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function tryRefreshToken() {
  if (isHttps && !isLocalhostHost && !import.meta.env.VITE_API_BASE_URL && BASE_URL.includes('localhost')) {
    return false;
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 1200);

  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      signal: controller.signal,
      credentials: 'include',
      headers: buildRequestHeaders(),
      body: JSON.stringify({}),
    });
    clearTimeout(timeoutId);
    return res.ok;
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('Token refresh unreachable:', err.message);
    return false;
  }
}
