/**
 * Backwards-compatible barrel re-exporting the modular domain API layer from `src/api/`.
 */
export {
  ApiError,
  api,
  authApi,
  executionApi,
  filesApi,
  invitationsApi,
  projectsApi,
  versionsApi,
  type RuntimeStatus,
} from '../api';
