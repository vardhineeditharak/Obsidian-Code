import { clientEnv } from '../config/env';
import type { User } from '../lib/types';
import { ApiError } from '../utils/errors';
import { readStorage, removeStorage, writeStorage } from '../utils/storage';

export const TOKEN_KEY = 'obsidian_token';
export const USER_KEY = 'obsidian_user';

export function persistAuthSession(data: { user: User; token: string }): void {
  writeStorage(TOKEN_KEY, data.token);
  writeStorage(USER_KEY, JSON.stringify(data.user));
}

export function clearAuthSession(): void {
  removeStorage(TOKEN_KEY);
  removeStorage(USER_KEY);
}

export function getAuthHeaders(includeJsonContentType: boolean = true): HeadersInit {
  const token = readStorage(TOKEN_KEY);
  return {
    ...(includeJsonContentType ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ message: res.statusText }));
    const message =
      typeof errorData?.message === 'string' && errorData.message.trim()
        ? errorData.message
        : `Request failed with status ${res.status}`;
    const code = typeof errorData?.code === 'string' ? errorData.code : undefined;
    throw new ApiError(message, res.status, code, errorData);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

/**
 * Typed JSON HTTP client with centralized auth headers, env base URL, and ApiError normalization.
 */
export async function requestJson<T>(
  path: string,
  init: RequestInit = {},
  options: { withAuth?: boolean; jsonBody?: unknown } = {}
): Promise<T> {
  const { withAuth = true, jsonBody } = options;
  const hasBody = jsonBody !== undefined;
  const baseHeaders = withAuth
    ? getAuthHeaders(hasBody)
    : hasBody
      ? { 'Content-Type': 'application/json' }
      : {};

  let res: Response;
  try {
    res = await fetch(`${clientEnv.apiBaseUrl}${path}`, {
      ...init,
      headers: {
        ...baseHeaders,
        ...(init.headers ?? {}),
      },
      ...(hasBody ? { body: JSON.stringify(jsonBody) } : {}),
    });
  } catch (err: unknown) {
    throw new ApiError(
      err instanceof Error && err.message ? err.message : 'Network request failed',
      0,
      'NETWORK_ERROR'
    );
  }

  return handleResponse<T>(res);
}
