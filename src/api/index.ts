import { authApi } from './authApi';
import { executionApi, type RuntimeStatus } from './executionApi';
import { filesApi } from './filesApi';
import { invitationsApi } from './invitationsApi';
import { projectsApi } from './projectsApi';
import { versionsApi } from './versionsApi';

export { ApiError } from '../utils/errors';
export { authApi } from './authApi';
export { executionApi, type RuntimeStatus } from './executionApi';
export { filesApi } from './filesApi';
export { invitationsApi } from './invitationsApi';
export { projectsApi } from './projectsApi';
export { versionsApi } from './versionsApi';

/**
 * Unified REST API facade combining all domain API modules.
 */
export const api = {
  ...authApi,
  ...projectsApi,
  ...filesApi,
  ...versionsApi,
  ...invitationsApi,
  ...executionApi,
};
