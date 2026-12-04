/**
 * Centralized client-side environment configuration.
 * All Vite `import.meta.env` lookups live here so application code never accesses raw env vars directly.
 */
export interface ClientEnvConfig {
  readonly clerkPublishableKey: string;
  readonly apiBaseUrl: string;
  readonly isDev: boolean;
  readonly mode: string;
}

const rawEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : ({} as Record<string, string | boolean | undefined>);

export const clientEnv: ClientEnvConfig = {
  clerkPublishableKey: typeof rawEnv.VITE_CLERK_PUBLISHABLE_KEY === 'string' ? rawEnv.VITE_CLERK_PUBLISHABLE_KEY : '',
  apiBaseUrl: typeof rawEnv.VITE_API_BASE_URL === 'string' && rawEnv.VITE_API_BASE_URL.trim()
    ? rawEnv.VITE_API_BASE_URL.trim()
    : '/api',
  isDev: Boolean(rawEnv.DEV),
  mode: typeof rawEnv.MODE === 'string' ? rawEnv.MODE : 'development',
};
