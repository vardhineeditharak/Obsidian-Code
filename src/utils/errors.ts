/**
 * Typed HTTP/API error with status code, optional machine code, and server payload details.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly details?: unknown;

  constructor(message: string, status: number = 500, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface ClerkErrorLike {
  errors?: Array<{ message?: string; longMessage?: string }>;
  message?: string;
}

/**
 * Extracts a safe, human-readable error message from unknown thrown values.
 */
export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  if (typeof err === 'string' && err.trim()) {
    return err;
  }
  return fallback;
}

/**
 * Extracts the most descriptive message from a Clerk SDK error object.
 */
export function extractClerkErrorMessage(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback;
  const clerkErr = err as ClerkErrorLike;
  return (
    clerkErr.errors?.[0]?.longMessage ||
    clerkErr.errors?.[0]?.message ||
    clerkErr.message ||
    fallback
  );
}
