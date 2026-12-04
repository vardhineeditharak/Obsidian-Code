/**
 * Safe browser storage helpers that guard against SSR, quota errors, and restricted privacy modes.
 */
export function readStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-browsing exceptions
  }
}

export function removeStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage access exceptions
  }
}

export function readSessionStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeSessionStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Ignore sessionStorage exceptions
  }
}

export function removeSessionStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Ignore sessionStorage exceptions
  }
}

export function readAllowedPreference<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T
): T {
  const val = readStorage(key);
  if (val && (allowed as readonly string[]).includes(val)) {
    return val as T;
  }
  return fallback;
}
