import { clientEnv } from '../config/env';
import type { User } from '../lib/types';
import {
  clearAuthSession,
  getAuthHeaders,
  persistAuthSession,
  requestJson,
} from './httpClient';

export const authApi = {
  async register(email: string, password: string, name: string): Promise<{ user: User; token: string }> {
    const data = await requestJson<{ user: User; token: string }>(
      '/auth/register',
      { method: 'POST' },
      { withAuth: false, jsonBody: { email, password, name } }
    );
    persistAuthSession(data);
    return data;
  },

  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    const data = await requestJson<{ user: User; token: string }>(
      '/auth/login',
      { method: 'POST' },
      { withAuth: false, jsonBody: { email, password } }
    );
    persistAuthSession(data);
    return data;
  },

  async syncClerkUser(params: {
    clerkId: string;
    email: string;
    name: string;
    avatar?: string;
    sessionToken: string;
  }): Promise<{ user: User; token: string }> {
    const data = await requestJson<{ user: User; token: string }>(
      '/auth/clerk-sync',
      { method: 'POST' },
      { withAuth: false, jsonBody: params }
    );
    persistAuthSession(data);
    return data;
  },

  async getMe(): Promise<User> {
    return requestJson<User>('/auth/me');
  },

  async logout(): Promise<void> {
    try {
      await fetch(`${clientEnv.apiBaseUrl}/auth/logout`, {
        method: 'POST',
        headers: getAuthHeaders(false),
      });
    } catch {
      // Clear local session even if server logout fails
    } finally {
      clearAuthSession();
    }
  },

  async getOAuthProviders(): Promise<{ github: boolean }> {
    return requestJson<{ github: boolean }>('/auth/oauth/providers', {}, { withAuth: false });
  },
};
