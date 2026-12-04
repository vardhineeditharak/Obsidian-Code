import { describe, it, expect } from 'vitest';
import { clientEnv } from '../src/config/env';
import { ApiError, getErrorMessage, extractClerkErrorMessage } from '../src/utils/errors';
import { extractInviteToken, getPasswordStrength } from '../src/utils/formatters';
import { initialWorkspaceState, workspaceReducer } from '../src/state/workspaceReducer';
import {
  BadRequestError,
  ForbiddenError,
  HttpError,
  NotFoundError,
} from '../server/utils/errors';

describe('Architecture Modules: Config, Errors, Formatters & Workspace Reducer', () => {
  it('provides typed clientEnv defaults without throwing', () => {
    expect(typeof clientEnv.apiBaseUrl).toBe('string');
    expect(clientEnv.apiBaseUrl).toBe('/api');
    expect(typeof clientEnv.clerkPublishableKey).toBe('string');
  });

  it('normalizes client ApiError and Clerk errors cleanly', () => {
    const err = new ApiError('Forbidden', 403, 'FORBIDDEN');
    expect(err.status).toBe(403);
    expect(err.code).toBe('FORBIDDEN');
    expect(getErrorMessage(err, 'Fallback')).toBe('Forbidden');
    expect(getErrorMessage(null, 'Fallback')).toBe('Fallback');
    expect(
      extractClerkErrorMessage({ errors: [{ longMessage: 'Token expired' }] }, 'Default')
    ).toBe('Token expired');
  });

  it('validates password strength and extracts invite tokens', () => {
    expect(getPasswordStrength('short').label).toBe('Needs 8+ chars');
    expect(getPasswordStrength('LongEnoughPass99!').label).toBe('Strong');
    expect(extractInviteToken('https://obsidian.dev/join/abc123 ')).toBe('abc123');
    expect(extractInviteToken('  raw-token  ')).toBe('raw-token');
  });

  it('transitions workspaceReducer state deterministically', () => {
    const withTabs = workspaceReducer(initialWorkspaceState, {
      type: 'SET_OPEN_TABS',
      openFileIds: ['f1', 'f2'],
    });
    expect(withTabs.openFileIds).toEqual(['f1', 'f2']);

    const split = workspaceReducer(withTabs, {
      type: 'TOGGLE_SPLIT',
      direction: 'horizontal',
    });
    expect(split.isSplit).toBe(true);
    expect(split.splitDirection).toBe('horizontal');

    const saved = workspaceReducer(split, {
      type: 'SET_SAVE_STATE',
      saveState: 'saved',
      lastSavedAt: 1700000000000,
    });
    expect(saved.saveState).toBe('saved');
    expect(saved.lastSavedAt).toBe(1700000000000);
  });

  it('constructs typed server HttpErrors with expected status codes', () => {
    expect(new BadRequestError('Invalid').status).toBe(400);
    expect(new ForbiddenError().status).toBe(403);
    expect(new NotFoundError().status).toBe(404);
    expect(new HttpError(429, 'Too many requests').status).toBe(429);
  });
});
