import type { ProjectRole } from '../lib/types';
import { requestJson } from './httpClient';

export const invitationsApi = {
  async createInvitation(
    projectId: string,
    role: ProjectRole
  ): Promise<{ token: string; inviteUrl: string }> {
    return requestJson<{ token: string; inviteUrl: string }>(
      `/projects/${encodeURIComponent(projectId)}/invitations`,
      { method: 'POST' },
      { jsonBody: { role } }
    );
  },

  async acceptInvitation(
    token: string
  ): Promise<{ projectId: string; role: ProjectRole; message: string }> {
    return requestJson<{ projectId: string; role: ProjectRole; message: string }>(
      `/invitations/${encodeURIComponent(token)}/accept`,
      { method: 'POST' }
    );
  },
};
