// API client for the Xypher Express/MongoDB backend.
// Never put GitHub tokens or secrets in frontend code; backend handles GitHub OAuth & API calls.

export function getApiBaseUrl() {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_API_BASE_URL
      : '';
  return typeof configured === 'string' ? configured.trim().replace(/\/$/, '') : '';
}

export const API_BASE_URL = getApiBaseUrl();

export function isBackendConfigured() {
  return Boolean(getApiBaseUrl());
}

export class ApiError extends Error {
  constructor(message, { code = 'API_ERROR', status = 0, details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

const TOKEN_KEY = 'xypher_session_token';

export function getSessionToken() {
  if (typeof window === 'undefined' || !window.localStorage) return '';
  return window.localStorage.getItem(TOKEN_KEY) || '';
}

export function setSessionToken(token) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export async function request(path, options = {}) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      'Backend connectivity is unavailable. Configure VITE_API_BASE_URL to load live repository scans.',
      { code: 'BACKEND_UNAVAILABLE', status: 0 },
    );
  }

  const token = getSessionToken();
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError(
      'Unable to reach the Xypher backend server. Verify the Express API is running and reachable.',
      { code: 'BACKEND_UNAVAILABLE', status: 0, details: err?.message },
    );
  }

  const contentType = response.headers?.get?.('content-type') ?? '';
  let payload = null;
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else if (response.ok) {
    throw new ApiError(
      'Backend returned an unexpected non-JSON response.',
      { code: 'BACKEND_UNAVAILABLE', status: response.status },
    );
  }

  if (!response.ok) {
    const serverMessage = payload?.error || payload?.message;
    if (response.status === 429 || payload?.code === 'RATE_LIMITED') {
      const resetAt = response.headers?.get?.('x-ratelimit-reset') || payload?.resetAt;
      throw new ApiError(
        serverMessage || 'GitHub API rate limit reached. Please retry after the rate limit resets.',
        { code: 'RATE_LIMITED', status: response.status, details: { resetAt } },
      );
    }
    if (response.status === 401) {
      throw new ApiError(serverMessage || 'Authentication required. Please sign in.', {
        code: 'UNAUTHORIZED',
        status: response.status,
        details: payload,
      });
    }
    if (response.status === 404) {
      throw new ApiError(
        serverMessage || 'Repository or scan was not found.',
        { code: 'NOT_FOUND', status: response.status, details: payload },
      );
    }
    if (response.status === 400 || response.status === 422) {
      throw new ApiError(
        serverMessage || 'Invalid repository specification or unsupported request.',
        { code: 'INVALID_REPOSITORY', status: response.status, details: payload },
      );
    }
    if (response.status >= 500) {
      throw new ApiError(
        serverMessage || `Backend or GitHub API error (${response.status}).`,
        { code: 'GITHUB_ERROR', status: response.status, details: payload },
      );
    }
    throw new ApiError(serverMessage || `Request failed (${response.status}).`, {
      code: 'API_ERROR',
      status: response.status,
      details: payload,
    });
  }

  return payload;
}

export const mockResponse = (data) => Promise.resolve(structuredClone(data));
