'use client';

// The sign-in token is kept in memory first, then in the browser for the visit.
// A page inside a frame can lose cookies and sometimes storage, so memory is the
// part that always works.

const TOKEN_KEY = 'heggiehub-admin-token';

let memoryToken: string | null = null;

export function saveToken(token: string): void {
  memoryToken = token;
  try {
    window.sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Memory still holds it.
  }
}

export function clearToken(): void {
  memoryToken = null;
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nothing to clear.
  }
}

export function tokenHeader(): Record<string, string> {
  let token = memoryToken;

  if (!token) {
    try {
      token = window.sessionStorage.getItem(TOKEN_KEY);
    } catch {
      token = null;
    }
  }

  return token ? { 'x-admin-token': token } : {};
}

// Headers for a request to an admin route.
export function adminHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return { ...extra, ...tokenHeader() };
}
